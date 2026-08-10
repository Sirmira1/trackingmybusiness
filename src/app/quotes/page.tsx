import { prisma, getCurrentUser } from "@/lib/db";
import { quoteTotals } from "@/lib/calc";
import { QuotesView } from "./quotes-view";

export const dynamic = "force-dynamic";

export default async function QuotesPage() {
  const user = await getCurrentUser();

  const quotes = await prisma.quote.findMany({
    where: { userId: user.id },
    include: {
      items: true,
      client: { select: { id: true, name: true, company: true } },
      lead: { select: { id: true, name: true, company: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: [{ issueDate: "desc" }, { number: "desc" }],
  });

  const rows = quotes.map((quote) => {
    const totals = quoteTotals(quote);
    return {
      id: quote.id,
      number: quote.number,
      title: quote.title,
      clientName:
        quote.client?.company ||
        quote.client?.name ||
        quote.lead?.company ||
        quote.lead?.name ||
        "Unassigned",
      clientId: quote.clientId,
      projectName: quote.project?.name ?? null,
      pricingType: quote.pricingType,
      issueDate: quote.issueDate,
      expiryDate: quote.expiryDate,
      status: totals.status,
      total: totals.total,
      estimatedHours: quote.estimatedHours,
      isExpired: totals.isExpired,
      expiringSoon: totals.expiringSoon,
    };
  });

  const decided = rows.filter((r) => ["Accepted", "Rejected"].includes(r.status));
  const accepted = rows.filter((r) => r.status === "Accepted");

  return (
    <QuotesView
      rows={rows}
      summary={{
        openValue: rows
          .filter((r) => ["Draft", "Sent", "Viewed"].includes(r.status))
          .reduce((s, r) => s + r.total, 0),
        acceptedValue: accepted.reduce((s, r) => s + r.total, 0),
        winRate: decided.length ? (accepted.length / decided.length) * 100 : 0,
        expiringSoon: rows.filter((r) => r.expiringSoon).length,
        total: rows.length,
      }}
    />
  );
}

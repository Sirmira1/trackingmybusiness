import { notFound } from "next/navigation";
import { prisma, getCurrentUser } from "@/lib/db";
import { quoteTotals } from "@/lib/calc";
import { QuoteDetail } from "./quote-detail";

export const dynamic = "force-dynamic";

export default async function QuotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const settings = user.settings!;

  const quote = await prisma.quote.findFirst({
    where: { id, userId: user.id },
    include: {
      items: { orderBy: { order: "asc" } },
      client: true,
      lead: true,
      project: { select: { id: true, name: true } },
    },
  });

  if (!quote) notFound();

  const party = quote.client
    ? {
        name: quote.client.name,
        company: quote.client.company,
        email: quote.client.email,
        phone: quote.client.phone,
        address: quote.client.address,
      }
    : quote.lead
      ? {
          name: quote.lead.name,
          company: quote.lead.company,
          email: quote.lead.email,
          phone: quote.lead.phone,
          address: null,
        }
      : { name: "Unassigned", company: null, email: null, phone: null, address: null };

  return (
    <QuoteDetail
      quote={{
        id: quote.id,
        number: quote.number,
        title: quote.title,
        description: quote.description,
        status: quote.status,
        pricingType: quote.pricingType,
        issueDate: quote.issueDate,
        expiryDate: quote.expiryDate,
        sentAt: quote.sentAt,
        viewedAt: quote.viewedAt,
        respondedAt: quote.respondedAt,
        clientId: quote.clientId,
        leadId: quote.leadId,
        projectId: quote.projectId,
        discountType: quote.discountType,
        discountValue: quote.discountValue,
        taxRate: quote.taxRate,
        estimatedHours: quote.estimatedHours,
        notes: quote.notes,
        terms: quote.terms,
      }}
      totals={quoteTotals(quote)}
      items={quote.items.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        unit: item.unit,
        taxable: item.taxable,
      }))}
      party={party}
      clientId={quote.clientId}
      projectName={quote.project?.name ?? null}
      business={{
        businessName: settings.businessName,
        ownerName: settings.ownerName,
        email: settings.email,
        phone: settings.phone,
        website: settings.website,
        address: settings.address,
        businessNumber: settings.businessNumber,
        logoUrl: settings.logoUrl,
        taxName: settings.taxName,
      }}
    />
  );
}

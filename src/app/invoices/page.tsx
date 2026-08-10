import { prisma, getCurrentUser } from "@/lib/db";
import { invoiceTotals, isReceivable } from "@/lib/calc";
import { InvoicesView } from "./invoices-view";

export const dynamic = "force-dynamic";

export default async function InvoicesPage() {
  const user = await getCurrentUser();

  const invoices = await prisma.invoice.findMany({
    where: { userId: user.id },
    include: {
      items: true,
      payments: true,
      client: { select: { id: true, name: true, company: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: [{ issueDate: "desc" }, { number: "desc" }],
  });

  const rows = invoices.map((invoice) => {
    const totals = invoiceTotals(invoice);
    return {
      id: invoice.id,
      number: invoice.number,
      title: invoice.title,
      clientId: invoice.clientId,
      clientName: invoice.client.company || invoice.client.name,
      projectId: invoice.projectId,
      projectName: invoice.project?.name ?? null,
      issueDate: invoice.issueDate,
      dueDate: invoice.dueDate,
      status: totals.status,
      storedStatus: invoice.status,
      total: totals.total,
      paid: totals.paid,
      balance: totals.balance,
      isOverdue: totals.isOverdue,
      daysOverdue: totals.daysOverdue,
      itemCount: invoice.items.length,
    };
  });

  const receivable = rows.filter((r) => isReceivable(r.storedStatus));

  return (
    <InvoicesView
      rows={rows}
      summary={{
        outstanding: receivable.reduce((s, r) => s + r.balance, 0),
        overdue: receivable.filter((r) => r.isOverdue).reduce((s, r) => s + r.balance, 0),
        overdueCount: receivable.filter((r) => r.isOverdue).length,
        paidThisYear: rows
          .filter((r) => r.issueDate.getFullYear() === new Date().getFullYear())
          .reduce((s, r) => s + r.paid, 0),
        draftCount: rows.filter((r) => r.status === "Draft").length,
        billedTotal: receivable.reduce((s, r) => s + r.total, 0),
      }}
    />
  );
}

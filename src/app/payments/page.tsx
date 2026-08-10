import { prisma, getCurrentUser } from "@/lib/db";
import { startOfMonth, startOfYear } from "@/lib/queries";
import { PaymentsView } from "./payments-view";

export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const user = await getCurrentUser();

  const payments = await prisma.payment.findMany({
    where: { userId: user.id },
    include: {
      client: { select: { id: true, name: true, company: true } },
      invoice: { select: { id: true, number: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: { date: "desc" },
  });

  const monthStart = startOfMonth();
  const yearStart = startOfYear();
  const sum = (rows: typeof payments) => rows.reduce((s, p) => s + p.amount, 0);

  return (
    <PaymentsView
      rows={payments.map((payment) => ({
        id: payment.id,
        amount: payment.amount,
        date: payment.date,
        method: payment.method,
        reference: payment.reference,
        notes: payment.notes,
        clientId: payment.clientId,
        clientName: payment.client?.company || payment.client?.name || null,
        invoiceId: payment.invoiceId,
        invoiceNumber: payment.invoice?.number ?? null,
        projectId: payment.projectId,
        projectName: payment.project?.name ?? null,
      }))}
      summary={{
        total: sum(payments),
        month: sum(payments.filter((p) => p.date >= monthStart)),
        year: sum(payments.filter((p) => p.date >= yearStart)),
        count: payments.length,
        average: payments.length ? sum(payments) / payments.length : 0,
      }}
    />
  );
}

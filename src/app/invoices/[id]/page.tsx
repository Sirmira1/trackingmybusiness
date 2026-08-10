import { notFound } from "next/navigation";
import { prisma, getCurrentUser } from "@/lib/db";
import { invoiceTotals } from "@/lib/calc";
import { InvoiceDetail } from "./invoice-detail";

export const dynamic = "force-dynamic";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const settings = user.settings!;

  const invoice = await prisma.invoice.findFirst({
    where: { id, userId: user.id },
    include: {
      items: { orderBy: { order: "asc" } },
      payments: { orderBy: { date: "desc" } },
      client: true,
      project: { select: { id: true, name: true } },
    },
  });

  if (!invoice) notFound();

  return (
    <InvoiceDetail
      invoice={{
        id: invoice.id,
        number: invoice.number,
        title: invoice.title,
        status: invoice.status,
        issueDate: invoice.issueDate,
        dueDate: invoice.dueDate,
        sentAt: invoice.sentAt,
        clientId: invoice.clientId,
        projectId: invoice.projectId,
        discountType: invoice.discountType,
        discountValue: invoice.discountValue,
        taxRate: invoice.taxRate,
        notes: invoice.notes,
        paymentInstructions: invoice.paymentInstructions,
      }}
      totals={invoiceTotals(invoice)}
      items={invoice.items.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        unit: item.unit,
        taxable: item.taxable,
      }))}
      payments={invoice.payments.map((payment) => ({
        id: payment.id,
        amount: payment.amount,
        date: payment.date,
        method: payment.method,
        reference: payment.reference,
        notes: payment.notes,
        clientId: payment.clientId,
        invoiceId: payment.invoiceId,
        projectId: payment.projectId,
      }))}
      client={{
        id: invoice.client.id,
        name: invoice.client.name,
        company: invoice.client.company,
        email: invoice.client.email,
        phone: invoice.client.phone,
        address: invoice.client.address,
      }}
      projectName={invoice.project?.name ?? null}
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

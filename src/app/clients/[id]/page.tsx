import { notFound } from "next/navigation";
import { prisma, getCurrentUser } from "@/lib/db";
import { clientStats, invoiceTotals, projectStats, quoteTotals } from "@/lib/calc";
import { ClientDetail } from "./client-detail";

export const dynamic = "force-dynamic";

export default async function ClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  const settings = user.settings!;

  const client = await prisma.client.findFirst({
    where: { id, userId: user.id },
    include: {
      projects: {
        include: {
          timeEntries: { select: { minutes: true, billable: true, rate: true } },
          expenses: { select: { amount: true, tax: true, business: true } },
          payments: { select: { amount: true, invoiceId: true } },
          tasks: { select: { status: true } },
          changeRequests: {
            select: {
              status: true,
              additionalCost: true,
              additionalHours: true,
              appliedToProject: true,
            },
          },
          invoices: {
            select: {
              id: true,
              status: true,
              dueDate: true,
              discountType: true,
              discountValue: true,
              taxRate: true,
              items: { select: { quantity: true, rate: true, taxable: true } },
              payments: { select: { amount: true } },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      },
      quotes: { include: { items: true }, orderBy: { issueDate: "desc" } },
      invoices: {
        include: { items: true, payments: true, project: { select: { name: true } } },
        orderBy: { issueDate: "desc" },
      },
      payments: {
        include: { invoice: { select: { number: true } } },
        orderBy: { date: "desc" },
      },
      expenses: { orderBy: { date: "desc" } },
      timeEntries: {
        include: { project: { select: { name: true } }, task: { select: { name: true } } },
        orderBy: { date: "desc" },
        take: 100,
      },
      communications: { orderBy: { date: "desc" } },
      documents: { orderBy: { createdAt: "desc" } },
      recurring: true,
    },
  });

  if (!client) notFound();

  const stats = clientStats(client);
  const projects = client.projects.map((project) => ({
    project: {
      id: project.id,
      name: project.name,
      status: project.status,
      priority: project.priority,
      targetDate: project.targetDate,
      billingType: project.billingType,
    },
    stats: projectStats(project as never, settings.defaultHourlyRate),
  }));

  const invoices = client.invoices.map((invoice) => ({
    id: invoice.id,
    number: invoice.number,
    title: invoice.title,
    projectName: invoice.project?.name ?? null,
    issueDate: invoice.issueDate,
    dueDate: invoice.dueDate,
    ...invoiceTotals(invoice),
  }));

  const quotes = client.quotes.map((quote) => ({
    id: quote.id,
    number: quote.number,
    title: quote.title,
    issueDate: quote.issueDate,
    expiryDate: quote.expiryDate,
    ...quoteTotals(quote),
  }));

  return (
    <ClientDetail
      client={{
        id: client.id,
        name: client.name,
        company: client.company,
        email: client.email,
        phone: client.phone,
        website: client.website,
        address: client.address,
        notes: client.notes,
        status: client.status,
        preferredContact: client.preferredContact,
        tags: client.tags,
        nextFollowUp: client.nextFollowUp,
        createdAt: client.createdAt,
      }}
      stats={stats}
      projects={projects}
      invoices={invoices}
      quotes={quotes}
      payments={client.payments.map((p) => ({
        id: p.id,
        amount: p.amount,
        date: p.date,
        method: p.method,
        reference: p.reference,
        notes: p.notes,
        invoiceNumber: p.invoice?.number ?? null,
        clientId: client.id,
        invoiceId: p.invoiceId,
        projectId: p.projectId,
      }))}
      expenses={client.expenses}
      timeEntries={client.timeEntries.map((t) => ({
        id: t.id,
        date: t.date,
        minutes: t.minutes,
        description: t.description,
        billable: t.billable,
        projectName: t.project?.name ?? null,
        taskName: t.task?.name ?? null,
      }))}
      communications={client.communications}
      documents={client.documents}
      recurring={client.recurring}
    />
  );
}

import { notFound } from "next/navigation";
import { prisma, getCurrentUser } from "@/lib/db";
import { invoiceTotals, projectStats } from "@/lib/calc";
import { ProjectDetail } from "./project-detail";

export const dynamic = "force-dynamic";

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  const project = await prisma.project.findFirst({
    where: { id, userId: user.id },
    include: {
      client: { select: { id: true, name: true, company: true, email: true } },
      service: { select: { id: true, name: true } },
      requirements: { orderBy: [{ category: "asc" }, { order: "asc" }] },
      tasks: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      timeEntries: {
        include: { task: { select: { name: true } } },
        orderBy: { date: "desc" },
      },
      expenses: { orderBy: { date: "desc" } },
      payments: {
        include: { invoice: { select: { number: true } } },
        orderBy: { date: "desc" },
      },
      changeRequests: { orderBy: { requestedDate: "desc" } },
      documents: { orderBy: { createdAt: "desc" } },
      quotes: { include: { items: true } },
      invoices: {
        include: { items: true, payments: true },
        orderBy: { issueDate: "desc" },
      },
    },
  });

  if (!project) notFound();

  const stats = projectStats(project as never, user.settings!.defaultHourlyRate);

  return (
    <ProjectDetail
      project={{
        id: project.id,
        name: project.name,
        description: project.description,
        clientId: project.clientId,
        clientName: project.client.company || project.client.name,
        clientContact: project.client.name,
        serviceId: project.serviceId,
        serviceName: project.service?.name ?? null,
        status: project.status,
        priority: project.priority,
        billingType: project.billingType,
        hourlyRate: project.hourlyRate,
        fixedPrice: project.fixedPrice,
        estimatedHours: project.estimatedHours,
        estimatedExpenses: project.estimatedExpenses,
        progress: project.progress,
        startDate: project.startDate,
        targetDate: project.targetDate,
        completedDate: project.completedDate,
        technologies: project.technologies,
        notes: project.notes,
        projectUrl: project.projectUrl,
        repoUrl: project.repoUrl,
        productionUrl: project.productionUrl,
        stagingUrl: project.stagingUrl,
      }}
      stats={stats}
      requirements={project.requirements}
      tasks={project.tasks}
      timeEntries={project.timeEntries.map((entry) => ({
        id: entry.id,
        date: entry.date,
        minutes: entry.minutes,
        description: entry.description,
        billable: entry.billable,
        invoiced: entry.invoiced,
        rate: entry.rate,
        taskId: entry.taskId,
        taskName: entry.task?.name ?? null,
        projectId: entry.projectId,
      }))}
      invoices={project.invoices.map((invoice) => ({
        id: invoice.id,
        number: invoice.number,
        issueDate: invoice.issueDate,
        dueDate: invoice.dueDate,
        ...invoiceTotals(invoice),
      }))}
      payments={project.payments.map((payment) => ({
        id: payment.id,
        amount: payment.amount,
        date: payment.date,
        method: payment.method,
        reference: payment.reference,
        invoiceNumber: payment.invoice?.number ?? null,
        clientId: payment.clientId,
        invoiceId: payment.invoiceId,
        projectId: payment.projectId,
      }))}
      expenses={project.expenses}
      changeRequests={project.changeRequests}
      documents={project.documents}
      quotes={project.quotes.map((q) => ({ id: q.id, number: q.number, status: q.status }))}
    />
  );
}

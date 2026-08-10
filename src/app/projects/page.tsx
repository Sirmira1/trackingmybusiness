import { prisma, getCurrentUser } from "@/lib/db";
import { projectStats } from "@/lib/calc";
import { ProjectsView } from "./projects-view";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const user = await getCurrentUser();
  const rate = user.settings!.defaultHourlyRate;

  const projects = await prisma.project.findMany({
    where: { userId: user.id },
    include: {
      client: { select: { id: true, name: true, company: true } },
      service: { select: { name: true } },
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
  });

  const rows = projects.map((project) => ({
    id: project.id,
    name: project.name,
    description: project.description,
    clientId: project.clientId,
    clientName: project.client.company || project.client.name,
    serviceId: project.serviceId,
    serviceName: project.service?.name ?? null,
    status: project.status,
    priority: project.priority,
    billingType: project.billingType,
    hourlyRate: project.hourlyRate,
    fixedPrice: project.fixedPrice,
    estimatedHours: project.estimatedHours,
    estimatedExpenses: project.estimatedExpenses,
    startDate: project.startDate,
    targetDate: project.targetDate,
    completedDate: project.completedDate,
    technologies: project.technologies,
    progress: project.progress,
    notes: project.notes,
    repoUrl: project.repoUrl,
    productionUrl: project.productionUrl,
    stagingUrl: project.stagingUrl,
    projectUrl: project.projectUrl,
    taskCount: project.tasks.length,
    openTasks: project.tasks.filter((t) => t.status !== "Done").length,
    stats: projectStats(project as never, rate),
  }));

  return <ProjectsView rows={rows} />;
}

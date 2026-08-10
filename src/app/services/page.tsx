import { prisma, getCurrentUser } from "@/lib/db";
import { ServicesView } from "./services-view";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const user = await getCurrentUser();

  const services = await prisma.service.findMany({
    where: { userId: user.id },
    include: {
      projects: {
        select: {
          id: true,
          name: true,
          status: true,
          payments: { select: { amount: true } },
          timeEntries: { select: { minutes: true } },
        },
      },
    },
    orderBy: [{ active: "desc" }, { name: "asc" }],
  });

  return (
    <ServicesView
      rows={services.map((service) => {
        const revenue = service.projects.reduce(
          (sum, project) => sum + project.payments.reduce((s, p) => s + p.amount, 0),
          0,
        );
        const minutes = service.projects.reduce(
          (sum, project) => sum + project.timeEntries.reduce((s, t) => s + t.minutes, 0),
          0,
        );
        return {
          id: service.id,
          name: service.name,
          description: service.description,
          pricingType: service.pricingType,
          defaultRate: service.defaultRate,
          taxable: service.taxable,
          active: service.active,
          notes: service.notes,
          projectCount: service.projects.length,
          activeProjects: service.projects.filter((p) =>
            ["Planning", "Quoted", "Active", "Waiting on Client", "Paused"].includes(
              p.status,
            ),
          ).length,
          revenue,
          hours: Math.round((minutes / 60) * 10) / 10,
          effectiveRate: minutes > 0 ? Math.round((revenue / (minutes / 60)) * 100) / 100 : 0,
        };
      })}
      defaultRate={user.settings!.defaultHourlyRate}
    />
  );
}

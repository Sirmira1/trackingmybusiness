import { prisma, getCurrentUser } from "@/lib/db";
import { monthlyEquivalent, round2 } from "@/lib/calc";
import { RecurringView } from "./recurring-view";

export const dynamic = "force-dynamic";

export default async function RecurringPage() {
  const user = await getCurrentUser();

  const items = await prisma.recurringService.findMany({
    where: { userId: user.id },
    include: {
      client: { select: { id: true, name: true, company: true } },
      project: { select: { id: true, name: true } },
      service: { select: { id: true, name: true } },
    },
    orderBy: [{ active: "desc" }, { nextBillingDate: "asc" }],
  });

  const active = items.filter((item) => item.active);
  const monthly = round2(
    active.reduce((sum, item) => sum + monthlyEquivalent(item.amount, item.frequency), 0),
  );

  const soon = new Date(Date.now() + 30 * 86_400_000);

  return (
    <RecurringView
      rows={items.map((item) => ({
        id: item.id,
        name: item.name,
        amount: item.amount,
        frequency: item.frequency,
        startDate: item.startDate,
        endDate: item.endDate,
        nextBillingDate: item.nextBillingDate,
        active: item.active,
        notes: item.notes,
        clientId: item.clientId,
        clientName: item.client.company || item.client.name,
        projectId: item.projectId,
        projectName: item.project?.name ?? null,
        serviceId: item.serviceId,
        monthlyValue: monthlyEquivalent(item.amount, item.frequency),
      }))}
      summary={{
        monthly,
        yearly: round2(monthly * 12),
        activeCount: active.length,
        dueSoon: active.filter(
          (item) => item.nextBillingDate && item.nextBillingDate <= soon,
        ).length,
        dueSoonValue: round2(
          active
            .filter((item) => item.nextBillingDate && item.nextBillingDate <= soon)
            .reduce((sum, item) => sum + item.amount, 0),
        ),
      }}
    />
  );
}

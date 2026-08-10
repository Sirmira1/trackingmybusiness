import { prisma, getCurrentUser } from "@/lib/db";
import { startOfDay, startOfMonth, startOfWeek } from "@/lib/queries";
import { round2 } from "@/lib/calc";
import { TimeView } from "./time-view";

export const dynamic = "force-dynamic";

export default async function TimePage() {
  const user = await getCurrentUser();
  const rate = user.settings!.defaultHourlyRate;

  const entries = await prisma.timeEntry.findMany({
    where: { userId: user.id },
    include: {
      project: { select: { id: true, name: true, hourlyRate: true } },
      client: { select: { id: true, name: true, company: true } },
      task: { select: { id: true, name: true } },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: 500,
  });

  const today = startOfDay();
  const weekStart = startOfWeek();
  const monthStart = startOfMonth();

  const sumMinutes = (rows: typeof entries) =>
    rows.reduce((sum, entry) => sum + entry.minutes, 0);
  const billableValue = (rows: typeof entries) =>
    round2(
      rows
        .filter((entry) => entry.billable)
        .reduce(
          (sum, entry) =>
            sum + (entry.minutes / 60) * (entry.rate ?? entry.project?.hourlyRate ?? rate),
          0,
        ),
    );

  const todayEntries = entries.filter((e) => e.date >= today);
  const weekEntries = entries.filter((e) => e.date >= weekStart);
  const monthEntries = entries.filter((e) => e.date >= monthStart);

  return (
    <TimeView
      entries={entries.map((entry) => ({
        id: entry.id,
        date: entry.date,
        minutes: entry.minutes,
        description: entry.description,
        billable: entry.billable,
        invoiced: entry.invoiced,
        rate: entry.rate,
        running: entry.running,
        accumulatedSec: entry.accumulatedSec,
        projectId: entry.projectId,
        projectName: entry.project?.name ?? null,
        clientName: entry.client?.company || entry.client?.name || null,
        taskId: entry.taskId,
        taskName: entry.task?.name ?? null,
        startedAt: entry.startedAt,
        endedAt: entry.endedAt,
      }))}
      totals={{
        todayMinutes: sumMinutes(todayEntries),
        weekMinutes: sumMinutes(weekEntries),
        monthMinutes: sumMinutes(monthEntries),
        weekValue: billableValue(weekEntries),
        monthValue: billableValue(monthEntries),
        billableMonth: sumMinutes(monthEntries.filter((e) => e.billable)),
        uninvoicedValue: billableValue(entries.filter((e) => !e.invoiced)),
      }}
      pausedTimers={entries
        .filter((e) => !e.running && e.accumulatedSec > 0 && e.minutes === 0)
        .map((e) => ({
          id: e.id,
          accumulatedSec: e.accumulatedSec,
          description: e.description,
        }))}
    />
  );
}

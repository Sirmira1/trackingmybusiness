import { prisma, getCurrentUser } from "./db";
import {
  invoiceTotals,
  isReceivable,
  monthlyEquivalent,
  projectStats,
  quoteTotals,
  round2,
  timerSeconds,
} from "./calc";
import { OPEN_PROJECT_STATUSES } from "./constants";

export const dynamic = "force-dynamic";

// ---------------------------------------------------------------------------
// Date helpers (local time — a freelancer's "this month" is their own month)
// ---------------------------------------------------------------------------

export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
export function endOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}
export function startOfWeek(d = new Date()) {
  const x = startOfDay(d);
  const day = (x.getDay() + 6) % 7; // Monday based
  x.setDate(x.getDate() - day);
  return x;
}
export function startOfMonth(d = new Date()) {
  const x = startOfDay(d);
  x.setDate(1);
  return x;
}
export function startOfYear(d = new Date()) {
  const x = startOfMonth(d);
  x.setMonth(0);
  return x;
}
export function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
export function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-CA", {
    month: "short",
    year: "2-digit",
  });
}
export function lastMonths(count: number) {
  const keys: string[] = [];
  const d = startOfMonth();
  for (let i = count - 1; i >= 0; i -= 1) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    keys.push(monthKey(x));
  }
  return keys;
}

// ---------------------------------------------------------------------------
// One shared load of the business, reused by dashboard + analytics
// ---------------------------------------------------------------------------

export async function loadBusiness() {
  const user = await getCurrentUser();
  const userId = user.id;

  const [
    clients,
    projects,
    invoices,
    payments,
    expenses,
    timeEntries,
    tasks,
    leads,
    quotes,
    recurring,
    communications,
    events,
  ] = await Promise.all([
    prisma.client.findMany({ where: { userId }, orderBy: { name: "asc" } }),
    prisma.project.findMany({
      where: { userId },
      include: {
        client: { select: { id: true, name: true, company: true } },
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
    }),
    prisma.invoice.findMany({
      where: { userId },
      include: {
        items: true,
        payments: true,
        client: { select: { id: true, name: true, company: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { issueDate: "desc" },
    }),
    prisma.payment.findMany({
      where: { userId },
      include: {
        client: { select: { id: true, name: true } },
        invoice: { select: { id: true, number: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { date: "desc" },
    }),
    prisma.expense.findMany({
      where: { userId },
      include: {
        client: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { date: "desc" },
    }),
    prisma.timeEntry.findMany({
      where: { userId },
      include: {
        project: { select: { id: true, name: true, hourlyRate: true } },
        client: { select: { id: true, name: true } },
        task: { select: { id: true, name: true } },
      },
      orderBy: { date: "desc" },
    }),
    prisma.task.findMany({
      where: { userId },
      include: {
        project: { select: { id: true, name: true } },
        client: { select: { id: true, name: true } },
      },
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    }),
    prisma.lead.findMany({ where: { userId }, orderBy: [{ order: "asc" }, { createdAt: "desc" }] }),
    prisma.quote.findMany({
      where: { userId },
      include: {
        items: true,
        client: { select: { id: true, name: true } },
        lead: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { issueDate: "desc" },
    }),
    prisma.recurringService.findMany({
      where: { userId },
      include: { client: { select: { id: true, name: true } } },
      orderBy: { nextBillingDate: "asc" },
    }),
    prisma.communication.findMany({
      where: { userId },
      include: {
        client: { select: { id: true, name: true } },
        lead: { select: { id: true, name: true } },
      },
      orderBy: { date: "desc" },
    }),
    prisma.calendarEvent.findMany({
      where: { userId },
      include: {
        client: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { start: "asc" },
    }),
  ]);

  return {
    user,
    settings: user.settings!,
    clients,
    projects,
    invoices,
    payments,
    expenses,
    timeEntries,
    tasks,
    leads,
    quotes,
    recurring,
    communications,
    events,
  };
}

export type Business = Awaited<ReturnType<typeof loadBusiness>>;

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export async function getDashboard() {
  const biz = await loadBusiness();
  const rate = biz.settings.defaultHourlyRate;
  const now = new Date();
  const monthStart = startOfMonth(now);
  const yearStart = startOfYear(now);
  const weekStart = startOfWeek(now);
  const todayStart = startOfDay(now);

  const invoiceViews = biz.invoices.map((inv) => ({
    invoice: inv,
    totals: invoiceTotals(inv),
  }));

  const sum = (rows: { amount: number }[]) =>
    round2(rows.reduce((s, r) => s + Number(r.amount || 0), 0));

  const paymentsIn = (from: Date) => biz.payments.filter((p) => p.date >= from);
  const expensesIn = (from: Date) =>
    biz.expenses.filter((e) => e.date >= from && e.business);
  const expenseTotal = (rows: typeof biz.expenses) =>
    round2(rows.reduce((s, e) => s + e.amount + e.tax, 0));

  const totalRevenue = sum(biz.payments);
  const revenueMonth = sum(paymentsIn(monthStart));
  const revenueYear = sum(paymentsIn(yearStart));
  const expensesMonth = expenseTotal(expensesIn(monthStart));
  const expensesYear = expenseTotal(expensesIn(yearStart));
  const expensesAll = expenseTotal(biz.expenses.filter((e) => e.business));

  const outstanding = round2(
    invoiceViews
      .filter((v) => isReceivable(v.invoice.status))
      .reduce((s, v) => s + v.totals.balance, 0),
  );
  const overdue = round2(
    invoiceViews.filter((v) => v.totals.isOverdue).reduce((s, v) => s + v.totals.balance, 0),
  );

  const minutesIn = (from: Date, to?: Date) =>
    biz.timeEntries
      .filter((t) => t.date >= from && (!to || t.date <= to))
      .reduce((s, t) => s + t.minutes, 0);

  const projectViews = biz.projects.map((p) => ({
    project: p,
    stats: projectStats(p as never, rate),
  }));
  const activeProjects = projectViews.filter((v) =>
    OPEN_PROJECT_STATUSES.includes(v.project.status),
  );
  const overdueProjects = projectViews.filter((v) => v.stats.isOverdue);

  const activeClients = biz.clients.filter((c) =>
    ["Active", "Potential Client"].includes(c.status),
  );

  // ---- charts -------------------------------------------------------------
  const months = lastMonths(12);
  const byMonth = new Map(
    months.map((key) => [
      key,
      { key, month: monthLabel(key), revenue: 0, expenses: 0, profit: 0, hours: 0, billed: 0 },
    ]),
  );
  for (const p of biz.payments) {
    const row = byMonth.get(monthKey(p.date));
    if (row) row.revenue = round2(row.revenue + p.amount);
  }
  for (const e of biz.expenses) {
    if (!e.business) continue;
    const row = byMonth.get(monthKey(e.date));
    if (row) row.expenses = round2(row.expenses + e.amount + e.tax);
  }
  for (const t of biz.timeEntries) {
    const row = byMonth.get(monthKey(t.date));
    if (row) row.hours = round2(row.hours + t.minutes / 60);
  }
  for (const { invoice, totals } of invoiceViews) {
    if (!isReceivable(invoice.status)) continue;
    const row = byMonth.get(monthKey(invoice.issueDate));
    if (row) row.billed = round2(row.billed + totals.total);
  }
  const monthly = months.map((key) => {
    const row = byMonth.get(key)!;
    return { ...row, profit: round2(row.revenue - row.expenses) };
  });

  const revenueByClient = biz.clients
    .map((c) => ({
      name: c.company || c.name,
      value: round2(
        biz.payments.filter((p) => p.clientId === c.id).reduce((s, p) => s + p.amount, 0),
      ),
    }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const revenueByProject = projectViews
    .map((v) => ({ name: v.project.name, value: v.stats.collected }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const estimateAccuracy = projectViews
    .filter((v) => v.stats.estimatedHours > 0 && v.stats.hoursWorked > 0)
    .map((v) => ({
      name: v.project.name,
      estimated: v.stats.estimatedHours,
      actual: v.stats.hoursWorked,
    }))
    .sort((a, b) => b.actual - a.actual)
    .slice(0, 8);

  // ---- upcoming -----------------------------------------------------------
  const soon = new Date(now.getTime() + 14 * 86_400_000);

  const upcomingDeadlines = projectViews
    .filter(
      (v) =>
        v.project.targetDate &&
        !["Completed", "Cancelled"].includes(v.project.status) &&
        v.project.targetDate <= soon,
    )
    .sort((a, b) => a.project.targetDate!.getTime() - b.project.targetDate!.getTime());

  const upcomingTasks = biz.tasks
    .filter((t) => t.status !== "Done" && t.dueDate && t.dueDate <= soon)
    .sort((a, b) => a.dueDate!.getTime() - b.dueDate!.getTime())
    .slice(0, 8);

  const unpaidInvoices = invoiceViews
    .filter((v) => isReceivable(v.invoice.status) && v.totals.balance > 0.005)
    .sort(
      (a, b) =>
        (a.invoice.dueDate?.getTime() ?? Infinity) -
        (b.invoice.dueDate?.getTime() ?? Infinity),
    );

  const followUps = [
    ...biz.clients
      .filter((c) => c.nextFollowUp)
      .map((c) => ({
        id: c.id,
        kind: "client" as const,
        name: c.name,
        company: c.company,
        date: c.nextFollowUp!,
      })),
    ...biz.leads
      .filter((l) => l.nextFollowUp && !["Won", "Lost"].includes(l.status))
      .map((l) => ({
        id: l.id,
        kind: "lead" as const,
        name: l.name,
        company: l.company,
        date: l.nextFollowUp!,
      })),
    ...biz.communications
      .filter((c) => c.followUpDate && !c.followUpDone)
      .map((c) => ({
        id: c.clientId ?? c.id,
        kind: "communication" as const,
        name: c.client?.name ?? c.lead?.name ?? c.summary,
        company: c.summary,
        date: c.followUpDate!,
      })),
  ].sort((a, b) => a.date.getTime() - b.date.getTime());

  // Projects that need a nudge: overdue, over estimate, stalled, or unbilled.
  const needsAttention = activeProjects
    .map((v) => {
      const reasons: string[] = [];
      if (v.stats.isOverdue) reasons.push("Past deadline");
      if (v.stats.overEstimate) reasons.push("Over estimate");
      if (v.project.status === "Waiting on Client") reasons.push("Waiting on client");
      if (v.stats.unbilled > 0 && v.project.status === "Completed") {
        reasons.push("Not fully invoiced");
      }
      const stale =
        v.project.updatedAt.getTime() < now.getTime() - 21 * 86_400_000 &&
        v.project.status === "Active";
      if (stale) reasons.push("No activity in 3 weeks");
      return { ...v, reasons };
    })
    .filter((v) => v.reasons.length > 0);

  const runningTimer = biz.timeEntries.find((t) => t.running);

  const pipelineValue = round2(
    biz.leads
      .filter((l) => !["Won", "Lost"].includes(l.status))
      .reduce((s, l) => s + l.estimatedValue * (l.probability / 100), 0),
  );

  const recurringMonthly = round2(
    biz.recurring
      .filter((r) => r.active)
      .reduce((s, r) => s + monthlyEquivalent(r.amount, r.frequency), 0),
  );

  // A brand-new install shows a guided welcome instead of a wall of zeroes.
  const isEmpty =
    biz.clients.length === 0 &&
    biz.projects.length === 0 &&
    biz.leads.length === 0 &&
    biz.invoices.length === 0 &&
    biz.timeEntries.length === 0 &&
    biz.expenses.length === 0;

  return {
    settings: biz.settings,
    setup: {
      isEmpty,
      hasBusinessDetails: Boolean(
        biz.settings.businessName || biz.settings.ownerName,
      ),
      hasServices: await prisma.service.count({ where: { userId: biz.user.id } }),
    },
    stats: {
      totalRevenue,
      revenueMonth,
      revenueYear,
      outstanding,
      overdue,
      expensesMonth,
      expensesYear,
      expensesAll,
      netIncomeMonth: round2(revenueMonth - expensesMonth),
      netIncomeYear: round2(revenueYear - expensesYear),
      netIncomeTotal: round2(totalRevenue - expensesAll),
      activeClients: activeClients.length,
      totalClients: biz.clients.length,
      activeProjects: activeProjects.length,
      overdueProjects: overdueProjects.length,
      minutesToday: minutesIn(todayStart),
      minutesWeek: minutesIn(weekStart),
      minutesMonth: minutesIn(monthStart),
      openTasks: biz.tasks.filter((t) => t.status !== "Done").length,
      overdueTasks: biz.tasks.filter(
        (t) => t.status !== "Done" && t.dueDate && t.dueDate < todayStart,
      ).length,
      pipelineValue,
      recurringMonthly,
      unbilledValue: round2(
        activeProjects.reduce((s, v) => s + v.stats.unbilled, 0),
      ),
    },
    activeProjects: activeProjects.sort((a, b) => {
      const order = { Urgent: 0, High: 1, Medium: 2, Low: 3 } as Record<string, number>;
      return (
        (order[a.project.priority] ?? 9) - (order[b.project.priority] ?? 9) ||
        (a.project.targetDate?.getTime() ?? Infinity) -
          (b.project.targetDate?.getTime() ?? Infinity)
      );
    }),
    charts: { monthly, revenueByClient, revenueByProject, estimateAccuracy },
    upcoming: { upcomingDeadlines, upcomingTasks, unpaidInvoices, followUps, needsAttention },
    runningTimer: runningTimer
      ? { ...runningTimer, seconds: timerSeconds(runningTimer) }
      : null,
  };
}

// ---------------------------------------------------------------------------
// Analytics
// ---------------------------------------------------------------------------

export type RangeKey = "30d" | "90d" | "ytd" | "12m" | "all";

export function rangeStart(range: RangeKey): Date {
  const now = new Date();
  switch (range) {
    case "30d":
      return new Date(now.getTime() - 30 * 86_400_000);
    case "90d":
      return new Date(now.getTime() - 90 * 86_400_000);
    case "ytd":
      return startOfYear(now);
    case "12m":
      return new Date(now.getFullYear(), now.getMonth() - 11, 1);
    default:
      return new Date(2000, 0, 1);
  }
}

export async function getAnalytics(range: RangeKey = "12m") {
  const biz = await loadBusiness();
  const from = rangeStart(range);
  const rate = biz.settings.defaultHourlyRate;

  const payments = biz.payments.filter((p) => p.date >= from);
  const expenses = biz.expenses.filter((e) => e.date >= from && e.business);
  const entries = biz.timeEntries.filter((t) => t.date >= from);
  const invoiceViews = biz.invoices.map((i) => ({ invoice: i, totals: invoiceTotals(i) }));

  const revenue = round2(payments.reduce((s, p) => s + p.amount, 0));
  const expenseTotal = round2(expenses.reduce((s, e) => s + e.amount + e.tax, 0));
  const minutes = entries.reduce((s, t) => s + t.minutes, 0);
  const billableMinutes = entries.filter((t) => t.billable).reduce((s, t) => s + t.minutes, 0);

  const projectViews = biz.projects.map((p) => ({
    project: p,
    stats: projectStats(p as never, rate),
  }));
  const completed = projectViews.filter((v) => v.project.status === "Completed");

  const durations = completed
    .filter((v) => v.project.startDate && v.project.completedDate)
    .map((v) =>
      Math.max(
        1,
        Math.round(
          (v.project.completedDate!.getTime() - v.project.startDate!.getTime()) /
            86_400_000,
        ),
      ),
    );

  // Month buckets across the selected window.
  const monthsBack =
    range === "30d" ? 2 : range === "90d" ? 4 : range === "ytd" ? new Date().getMonth() + 1 : 12;
  const months = lastMonths(range === "all" ? 24 : monthsBack);
  const buckets = new Map(
    months.map((k) => [
      k,
      { key: k, month: monthLabel(k), revenue: 0, expenses: 0, profit: 0, hours: 0, billable: 0 },
    ]),
  );
  for (const p of biz.payments) {
    const b = buckets.get(monthKey(p.date));
    if (b) b.revenue = round2(b.revenue + p.amount);
  }
  for (const e of biz.expenses) {
    if (!e.business) continue;
    const b = buckets.get(monthKey(e.date));
    if (b) b.expenses = round2(b.expenses + e.amount + e.tax);
  }
  for (const t of biz.timeEntries) {
    const b = buckets.get(monthKey(t.date));
    if (!b) continue;
    b.hours = round2(b.hours + t.minutes / 60);
    if (t.billable) b.billable = round2(b.billable + t.minutes / 60);
  }
  const series = months.map((k) => {
    const b = buckets.get(k)!;
    return { ...b, profit: round2(b.revenue - b.expenses) };
  });

  const clientRows = biz.clients
    .map((c) => {
      const cPayments = biz.payments.filter((p) => p.clientId === c.id);
      const cProjects = projectViews.filter((v) => v.project.clientId === c.id);
      const cInvoices = invoiceViews.filter((v) => v.invoice.clientId === c.id);
      const cHours = round2(
        biz.timeEntries
          .filter((t) => t.clientId === c.id)
          .reduce((s, t) => s + t.minutes, 0) / 60,
      );
      const value = round2(cPayments.reduce((s, p) => s + p.amount, 0));
      return {
        id: c.id,
        name: c.company || c.name,
        status: c.status,
        revenue: value,
        outstanding: round2(
          cInvoices
            .filter((v) => isReceivable(v.invoice.status))
            .reduce((s, v) => s + v.totals.balance, 0),
        ),
        projects: cProjects.length,
        hours: cHours,
        effectiveRate: cHours > 0 ? round2(value / cHours) : 0,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const payingClients = clientRows.filter((c) => c.revenue > 0);
  const newClients = biz.clients.filter((c) => c.createdAt >= from).length;
  const returningClients = biz.clients.filter(
    (c) => projectViews.filter((v) => v.project.clientId === c.id).length > 1,
  ).length;

  const categoryTotals = new Map<string, number>();
  for (const e of expenses) {
    categoryTotals.set(
      e.category,
      round2((categoryTotals.get(e.category) ?? 0) + e.amount + e.tax),
    );
  }

  const serviceRows = await prisma.service.findMany({
    where: { userId: biz.user.id },
    include: { projects: { select: { id: true } } },
  });
  const revenueByService = serviceRows
    .map((s) => {
      const ids = new Set(s.projects.map((p) => p.id));
      return {
        name: s.name,
        value: round2(
          biz.payments
            .filter((p) => p.projectId && ids.has(p.projectId))
            .reduce((sum, p) => sum + p.amount, 0),
        ),
      };
    })
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);

  const leadsClosed = biz.leads.filter((l) => ["Won", "Lost"].includes(l.status));
  const leadsWon = biz.leads.filter((l) => l.status === "Won");

  return {
    settings: biz.settings,
    range,
    totals: {
      revenue,
      expenses: expenseTotal,
      profit: round2(revenue - expenseTotal),
      margin: revenue > 0 ? round2(((revenue - expenseTotal) / revenue) * 100) : 0,
      hours: round2(minutes / 60),
      billableHours: round2(billableMinutes / 60),
      nonBillableHours: round2((minutes - billableMinutes) / 60),
      billablePercent: minutes > 0 ? round2((billableMinutes / minutes) * 100) : 0,
      effectiveRate: minutes > 0 ? round2(revenue / (minutes / 60)) : 0,
      outstanding: round2(
        invoiceViews
          .filter((v) => isReceivable(v.invoice.status))
          .reduce((s, v) => s + v.totals.balance, 0),
      ),
      overdue: round2(
        invoiceViews.filter((v) => v.totals.isOverdue).reduce((s, v) => s + v.totals.balance, 0),
      ),
      totalClients: biz.clients.length,
      newClients,
      returningClients,
      avgClientValue:
        payingClients.length > 0
          ? round2(
              payingClients.reduce((s, c) => s + c.revenue, 0) / payingClients.length,
            )
          : 0,
      completedProjects: completed.length,
      activeProjects: projectViews.filter((v) =>
        OPEN_PROJECT_STATUSES.includes(v.project.status),
      ).length,
      avgProjectValue:
        projectViews.length > 0
          ? round2(
              projectViews.reduce((s, v) => s + v.stats.contractValue, 0) /
                projectViews.length,
            )
          : 0,
      avgProjectMargin:
        completed.length > 0
          ? round2(completed.reduce((s, v) => s + v.stats.margin, 0) / completed.length)
          : 0,
      avgHoursPerProject:
        projectViews.length > 0
          ? round2(
              projectViews.reduce((s, v) => s + v.stats.hoursWorked, 0) /
                projectViews.length,
            )
          : 0,
      avgProjectDays:
        durations.length > 0
          ? Math.round(durations.reduce((s, d) => s + d, 0) / durations.length)
          : 0,
      leadConversion:
        leadsClosed.length > 0
          ? round2((leadsWon.length / leadsClosed.length) * 100)
          : 0,
      pipelineValue: round2(
        biz.leads
          .filter((l) => !["Won", "Lost"].includes(l.status))
          .reduce((s, l) => s + l.estimatedValue, 0),
      ),
    },
    series,
    clientRows,
    projectRows: projectViews
      .map((v) => ({
        id: v.project.id,
        name: v.project.name,
        client: v.project.client.company || v.project.client.name,
        status: v.project.status,
        billingType: v.project.billingType,
        ...v.stats,
      }))
      .sort((a, b) => b.revenue - a.revenue),
    expenseCategories: [...categoryTotals.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value),
    revenueByService,
  };
}

// ---------------------------------------------------------------------------
// Alerts / notifications
// ---------------------------------------------------------------------------

export type Alert = {
  id: string;
  type: string;
  severity: "info" | "warning" | "danger";
  title: string;
  body: string;
  link: string;
  date: Date | null;
};

/**
 * Alerts are derived from live data rather than stored, so they can never be
 * stale. Only the dismissed state is persisted (keyed by alert id).
 */
export async function getAlerts(): Promise<Alert[]> {
  const biz = await loadBusiness();
  const now = new Date();
  const soon = new Date(now.getTime() + 7 * 86_400_000);
  const alerts: Alert[] = [];

  for (const invoice of biz.invoices) {
    const totals = invoiceTotals(invoice);
    if (!isReceivable(invoice.status) || totals.balance <= 0.005) continue;
    if (totals.isOverdue) {
      alerts.push({
        id: `invoice-overdue-${invoice.id}`,
        type: "invoice_overdue",
        severity: "danger",
        title: `${invoice.number} is ${totals.daysOverdue} days overdue`,
        body: `${invoice.client.name} owes ${totals.balance.toFixed(2)}`,
        link: `/invoices/${invoice.id}`,
        date: invoice.dueDate,
      });
    } else if (invoice.dueDate && invoice.dueDate <= soon) {
      alerts.push({
        id: `invoice-due-${invoice.id}`,
        type: "invoice_due",
        severity: "warning",
        title: `${invoice.number} is due soon`,
        body: `${invoice.client.name} · ${totals.balance.toFixed(2)} outstanding`,
        link: `/invoices/${invoice.id}`,
        date: invoice.dueDate,
      });
    }
  }

  for (const project of biz.projects) {
    if (["Completed", "Cancelled"].includes(project.status)) continue;
    if (!project.targetDate) continue;
    if (project.targetDate < now) {
      alerts.push({
        id: `project-overdue-${project.id}`,
        type: "deadline",
        severity: "danger",
        title: `${project.name} is past its deadline`,
        body: `${project.client.name} · due ${project.targetDate.toDateString()}`,
        link: `/projects/${project.id}`,
        date: project.targetDate,
      });
    } else if (project.targetDate <= soon) {
      alerts.push({
        id: `project-due-${project.id}`,
        type: "deadline",
        severity: "warning",
        title: `${project.name} is due soon`,
        body: `${project.client.name} · due ${project.targetDate.toDateString()}`,
        link: `/projects/${project.id}`,
        date: project.targetDate,
      });
    }
  }

  for (const task of biz.tasks) {
    if (task.status === "Done" || !task.dueDate) continue;
    if (task.dueDate < startOfDay(now)) {
      alerts.push({
        id: `task-overdue-${task.id}`,
        type: "task",
        severity: "warning",
        title: `Task overdue: ${task.name}`,
        body: task.project?.name ?? "No project",
        link: task.projectId ? `/projects/${task.projectId}` : "/tasks",
        date: task.dueDate,
      });
    }
  }

  for (const quote of biz.quotes) {
    const totals = quoteTotals(quote);
    if (totals.expiringSoon) {
      alerts.push({
        id: `quote-expiring-${quote.id}`,
        type: "quote_expiring",
        severity: "warning",
        title: `${quote.number} expires soon`,
        body: `${quote.client?.name ?? quote.lead?.name ?? "No client"} · ${totals.total.toFixed(2)}`,
        link: `/quotes/${quote.id}`,
        date: quote.expiryDate,
      });
    }
  }

  for (const client of biz.clients) {
    if (client.nextFollowUp && client.nextFollowUp <= soon) {
      alerts.push({
        id: `follow-up-client-${client.id}`,
        type: "follow_up",
        severity: "info",
        title: `Follow up with ${client.name}`,
        body: client.company ?? "",
        link: `/clients/${client.id}`,
        date: client.nextFollowUp,
      });
    }
  }

  for (const lead of biz.leads) {
    if (["Won", "Lost"].includes(lead.status)) continue;
    if (lead.nextFollowUp && lead.nextFollowUp <= soon) {
      alerts.push({
        id: `follow-up-lead-${lead.id}`,
        type: "follow_up",
        severity: "info",
        title: `Follow up with lead ${lead.name}`,
        body: lead.company ?? lead.need ?? "",
        link: `/leads`,
        date: lead.nextFollowUp,
      });
    }
  }

  for (const item of biz.recurring) {
    if (!item.active || !item.nextBillingDate) continue;
    if (item.nextBillingDate <= soon) {
      alerts.push({
        id: `recurring-${item.id}`,
        type: "recurring",
        severity: "info",
        title: `${item.name} bills soon`,
        body: `${item.client.name} · ${item.amount.toFixed(2)} ${item.frequency.toLowerCase()}`,
        link: "/recurring",
        date: item.nextBillingDate,
      });
    }
  }

  // Clients who have gone quiet.
  const quietCutoff = new Date(now.getTime() - 45 * 86_400_000);
  for (const client of biz.clients) {
    if (client.status !== "Active") continue;
    const last = biz.communications.find((c) => c.clientId === client.id);
    if (!last && client.createdAt < quietCutoff) {
      alerts.push({
        id: `quiet-${client.id}`,
        type: "follow_up",
        severity: "info",
        title: `No logged contact with ${client.name}`,
        body: "Active client with no communication history",
        link: `/clients/${client.id}`,
        date: null,
      });
    } else if (last && last.date < quietCutoff) {
      alerts.push({
        id: `quiet-${client.id}`,
        type: "follow_up",
        severity: "info",
        title: `Haven't contacted ${client.name} in a while`,
        body: `Last interaction ${last.date.toDateString()}`,
        link: `/clients/${client.id}`,
        date: last.date,
      });
    }
  }

  const dismissed = await prisma.notification.findMany({
    where: { userId: biz.user.id, dismissed: true },
    select: { id: true },
  });
  const dismissedIds = new Set(dismissed.map((d) => d.id));

  const severityRank = { danger: 0, warning: 1, info: 2 };
  return alerts
    .filter((a) => !dismissedIds.has(a.id))
    .sort(
      (a, b) =>
        severityRank[a.severity] - severityRank[b.severity] ||
        (a.date?.getTime() ?? Infinity) - (b.date?.getTime() ?? Infinity),
    );
}

// ---------------------------------------------------------------------------
// Global search
// ---------------------------------------------------------------------------

export type SearchGroup = {
  label: string;
  items: { id: string; title: string; subtitle: string; href: string }[];
};

export async function search(term: string): Promise<SearchGroup[]> {
  const q = term.trim();
  if (q.length < 1) return [];
  const user = await getCurrentUser();
  const userId = user.id;
  const like = { contains: q };
  const take = 6;

  const [clients, leads, projects, tasks, invoices, quotes, expenses, documents, payments] =
    await Promise.all([
      prisma.client.findMany({
        where: {
          userId,
          OR: [{ name: like }, { company: like }, { email: like }, { tags: like }],
        },
        take,
      }),
      prisma.lead.findMany({
        where: { userId, OR: [{ name: like }, { company: like }, { need: like }] },
        take,
      }),
      prisma.project.findMany({
        where: {
          userId,
          OR: [{ name: like }, { description: like }, { technologies: like }],
        },
        include: { client: { select: { name: true } } },
        take,
      }),
      prisma.task.findMany({
        where: { userId, OR: [{ name: like }, { description: like }] },
        include: { project: { select: { name: true } } },
        take,
      }),
      prisma.invoice.findMany({
        where: { userId, OR: [{ number: like }, { title: like }] },
        include: { client: { select: { name: true } } },
        take,
      }),
      prisma.quote.findMany({
        where: { userId, OR: [{ number: like }, { title: like }] },
        include: { client: { select: { name: true } } },
        take,
      }),
      prisma.expense.findMany({
        where: { userId, OR: [{ description: like }, { category: like }] },
        take,
      }),
      prisma.document.findMany({
        where: { userId, OR: [{ name: like }, { category: like }] },
        take,
      }),
      prisma.payment.findMany({
        where: { userId, OR: [{ reference: like }, { notes: like }] },
        include: { client: { select: { name: true } } },
        take,
      }),
    ]);

  const groups: SearchGroup[] = [
    {
      label: "Clients",
      items: clients.map((c) => ({
        id: c.id,
        title: c.name,
        subtitle: c.company || c.email || c.status,
        href: `/clients/${c.id}`,
      })),
    },
    {
      label: "Leads",
      items: leads.map((l) => ({
        id: l.id,
        title: l.name,
        subtitle: `${l.status}${l.company ? ` · ${l.company}` : ""}`,
        href: `/leads`,
      })),
    },
    {
      label: "Projects",
      items: projects.map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: `${p.client.name} · ${p.status}`,
        href: `/projects/${p.id}`,
      })),
    },
    {
      label: "Tasks",
      items: tasks.map((t) => ({
        id: t.id,
        title: t.name,
        subtitle: `${t.project?.name ?? "No project"} · ${t.status}`,
        href: t.projectId ? `/projects/${t.projectId}` : "/tasks",
      })),
    },
    {
      label: "Invoices",
      items: invoices.map((i) => ({
        id: i.id,
        title: i.number,
        subtitle: `${i.client.name} · ${i.status}`,
        href: `/invoices/${i.id}`,
      })),
    },
    {
      label: "Quotes",
      items: quotes.map((q2) => ({
        id: q2.id,
        title: q2.number,
        subtitle: `${q2.client?.name ?? "No client"} · ${q2.status}`,
        href: `/quotes/${q2.id}`,
      })),
    },
    {
      label: "Payments",
      items: payments.map((p) => ({
        id: p.id,
        title: `${p.amount.toFixed(2)} · ${p.method}`,
        subtitle: `${p.client?.name ?? "Unassigned"} · ${p.date.toDateString()}`,
        href: `/payments`,
      })),
    },
    {
      label: "Expenses",
      items: expenses.map((e) => ({
        id: e.id,
        title: e.description,
        subtitle: `${e.category} · ${e.amount.toFixed(2)}`,
        href: `/expenses`,
      })),
    },
    {
      label: "Documents",
      items: documents.map((d) => ({
        id: d.id,
        title: d.name,
        subtitle: d.category,
        href: `/documents`,
      })),
    },
  ];

  return groups.filter((g) => g.items.length > 0);
}

/** Option lists used by every relation picker in the app. */
export async function getPickerOptions() {
  const user = await getCurrentUser();
  const userId = user.id;
  const [clients, projects, tasks, services, invoices, leads] = await Promise.all([
    prisma.client.findMany({
      where: { userId },
      select: { id: true, name: true, company: true },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      where: { userId },
      select: { id: true, name: true, clientId: true, status: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.task.findMany({
      where: { userId },
      select: { id: true, name: true, projectId: true, status: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.service.findMany({
      where: { userId, active: true },
      select: { id: true, name: true, defaultRate: true, pricingType: true },
      orderBy: { name: "asc" },
    }),
    prisma.invoice.findMany({
      where: { userId, status: { notIn: ["Cancelled"] } },
      select: { id: true, number: true, clientId: true, status: true },
      orderBy: { issueDate: "desc" },
      take: 200,
    }),
    prisma.lead.findMany({
      where: { userId },
      select: { id: true, name: true, company: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return {
    client: clients.map((c) => ({
      value: c.id,
      label: c.company ? `${c.name} · ${c.company}` : c.name,
    })),
    project: projects.map((p) => ({
      value: p.id,
      label: p.name,
      parent: p.clientId,
      meta: p.status,
    })),
    task: tasks.map((t) => ({
      value: t.id,
      label: t.name,
      parent: t.projectId ?? undefined,
      meta: t.status,
    })),
    service: services.map((s) => ({
      value: s.id,
      label: `${s.name} · ${s.pricingType}`,
      meta: String(s.defaultRate),
    })),
    invoice: invoices.map((i) => ({
      value: i.id,
      label: i.number,
      parent: i.clientId,
      meta: i.status,
    })),
    lead: leads.map((l) => ({
      value: l.id,
      label: l.company ? `${l.name} · ${l.company}` : l.name,
    })),
  };
}

export type PickerOptions = Awaited<ReturnType<typeof getPickerOptions>>;

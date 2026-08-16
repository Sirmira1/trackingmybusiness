import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  CreditCard,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { getDashboard } from "@/lib/queries";
import { duration, dueLabel, fmtDate, money } from "@/lib/format";
import {
  INVOICE_STATUS_TONE,
  PRIORITY_TONE,
  PROJECT_STATUS_TONE,
} from "@/lib/constants";
import {
  Badge,
  Card,
  EmptyState,
  Progress,
  SectionHeader,
  StatTile,
  StatusBadge,
} from "@/components/ui";
import { QuickActions } from "@/components/quick-actions";
import { Welcome } from "@/components/welcome";
import {
  CategoryDonut,
  EstimateVsActual,
  ExpenseBars,
  HorizontalBars,
  HoursTrend,
  RevenueTrend,
} from "@/components/charts";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { stats, activeProjects, charts, upcoming, setup } = await getDashboard();

  if (setup.isEmpty) {
    return (
      <Welcome
        hasBusinessDetails={setup.hasBusinessDetails}
        hasServices={setup.hasServices > 0}
      />
    );
  }

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  })();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {greeting}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            {new Date().toLocaleDateString("en-CA", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
            {" · "}
            {duration(stats.minutesToday)} tracked today
          </p>
        </div>
      </div>

      <QuickActions />

      {/* ---------------- Business overview ---------------- */}
      <section>
        <SectionHeader title="Business overview" />
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
          <StatTile
            label="Revenue this month"
            value={money(stats.revenueMonth)}
            sub={`${money(stats.revenueYear)} this year`}
            tone="green"
            icon={<TrendingUp size={14} />}
          />
          <StatTile
            label="Outstanding"
            value={money(stats.outstanding)}
            sub={
              stats.overdue > 0 ? (
                <span className="text-[var(--red)]">
                  {money(stats.overdue)} overdue
                </span>
              ) : (
                "Nothing overdue"
              )
            }
            tone={stats.overdue > 0 ? "red" : "amber"}
            href="/invoices"
            icon={<Receipt size={14} />}
          />
          <StatTile
            label="Net income (month)"
            value={money(stats.netIncomeMonth)}
            sub={`${money(stats.expensesMonth)} expenses`}
            tone={stats.netIncomeMonth >= 0 ? "green" : "red"}
            icon={<Wallet size={14} />}
          />
          <StatTile
            label="Hours this week"
            value={duration(stats.minutesWeek)}
            sub={`${duration(stats.minutesMonth)} this month`}
            tone="cyan"
            href="/time"
            icon={<Clock size={14} />}
          />
          <StatTile
            label="Active projects"
            value={String(stats.activeProjects)}
            sub={
              stats.overdueProjects > 0 ? (
                <span className="text-[var(--red)]">
                  {stats.overdueProjects} overdue
                </span>
              ) : (
                "All on schedule"
              )
            }
            tone="violet"
            href="/projects"
          />
          <StatTile
            label="Active clients"
            value={String(stats.activeClients)}
            sub={`${stats.totalClients} total`}
            tone="blue"
            href="/clients"
          />
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
          <StatTile
            label="Total revenue"
            value={money(stats.totalRevenue)}
            sub="All time collected"
          />
          <StatTile
            label="Net income (year)"
            value={money(stats.netIncomeYear)}
            sub={`${money(stats.expensesYear)} expenses YTD`}
            tone={stats.netIncomeYear >= 0 ? "green" : "red"}
          />
          <StatTile
            label="Unbilled work"
            value={money(stats.unbilledValue)}
            sub="On active projects"
            tone="amber"
          />
          <StatTile
            label="Recurring / month"
            value={money(stats.recurringMonthly)}
            sub="Active retainers"
            href="/recurring"
            tone="cyan"
          />
          <StatTile
            label="Pipeline (weighted)"
            value={money(stats.pipelineValue)}
            sub="Open leads"
            href="/leads"
            tone="violet"
          />
          <StatTile
            label="Open tasks"
            value={String(stats.openTasks)}
            sub={
              stats.overdueTasks > 0 ? (
                <span className="text-[var(--red)]">{stats.overdueTasks} overdue</span>
              ) : (
                "Nothing overdue"
              )
            }
            href="/tasks"
          />
        </div>
      </section>

      {/* ---------------- Projects + upcoming ---------------- */}
      <div className="grid gap-5 xl:grid-cols-3">
        <section className="min-w-0 xl:col-span-2">
          <SectionHeader
            title="Active projects"
            subtitle="Progress, hours and money at a glance"
            href="/projects"
          />
          <Card padded={false}>
            {activeProjects.length === 0 ? (
              <EmptyState
                title="No active projects"
                hint="Create a project to start tracking time, hours and invoices against it."
              />
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Status</th>
                      <th className="w-[130px]">Progress</th>
                      <th>Deadline</th>
                      <th className="text-right">Hours</th>
                      <th className="text-right">Value</th>
                      <th className="text-right">Paid</th>
                      <th className="text-right">Remaining</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeProjects.slice(0, 8).map(({ project, stats: s }) => (
                      <tr key={project.id}>
                        <td>
                          <Link
                            href={`/projects/${project.id}`}
                            className="link block max-w-[220px] truncate font-medium"
                          >
                            {project.name}
                          </Link>
                          <span className="text-xs text-[var(--text-faint)]">
                            {project.client.company || project.client.name}
                          </span>
                        </td>
                        <td>
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge
                              status={project.status}
                              map={PROJECT_STATUS_TONE}
                            />
                            {project.priority !== "Medium" && (
                              <Badge tone={PRIORITY_TONE[project.priority]}>
                                {project.priority}
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td>
                          <Progress value={s.progress} showLabel />
                        </td>
                        <td>
                          {project.targetDate ? (
                            <span
                              className={
                                s.isOverdue
                                  ? "text-[var(--red)]"
                                  : "text-[var(--text-muted)]"
                              }
                            >
                              {fmtDate(project.targetDate, "MMM d")}
                              <span className="block text-[0.68rem] text-[var(--text-faint)]">
                                {dueLabel(project.targetDate)}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[var(--text-faint)]">—</span>
                          )}
                        </td>
                        <td className="tnum text-right">
                          <span
                            className={
                              s.overEstimate ? "text-[var(--amber)]" : undefined
                            }
                          >
                            {s.hoursWorked}
                          </span>
                          <span className="text-[var(--text-faint)]">
                            /{s.estimatedHours || "—"}
                          </span>
                        </td>
                        <td className="tnum text-right">{money(s.contractValue)}</td>
                        <td className="tnum text-right text-[var(--green)]">
                          {money(s.collected)}
                        </td>
                        <td className="tnum text-right">
                          {s.outstanding > 0 ? (
                            <span className="text-[var(--amber)]">
                              {money(s.outstanding)}
                            </span>
                          ) : (
                            <span className="text-[var(--text-faint)]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </section>

        <section className="min-w-0 space-y-4">
          {upcoming.needsAttention.length > 0 && (
            <div>
              <SectionHeader title="Needs attention" />
              <Card padded={false}>
                {upcoming.needsAttention.slice(0, 5).map(({ project, reasons }) => (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="flex items-start gap-2.5 border-b border-[var(--border)] px-3.5 py-2.5 last:border-0 hover:bg-[var(--surface-2)]"
                  >
                    <AlertTriangle
                      size={15}
                      className="mt-0.5 shrink-0 text-[var(--amber)]"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{project.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {reasons.join(" · ")}
                      </p>
                    </div>
                  </Link>
                ))}
              </Card>
            </div>
          )}

          <div>
            <SectionHeader title="Unpaid invoices" href="/invoices" />
            <Card padded={false}>
              {upcoming.unpaidInvoices.length === 0 ? (
                <EmptyState title="Everything is paid" hint="No outstanding balances." />
              ) : (
                upcoming.unpaidInvoices.slice(0, 5).map(({ invoice, totals }) => (
                  <Link
                    key={invoice.id}
                    href={`/invoices/${invoice.id}`}
                    className="flex items-center gap-3 border-b border-[var(--border)] px-3.5 py-2.5 last:border-0 hover:bg-[var(--surface-2)]"
                  >
                    <CreditCard size={15} className="shrink-0 text-[var(--text-faint)]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {invoice.number} · {invoice.client.name}
                      </p>
                      <p className="text-xs text-[var(--text-faint)]">
                        {invoice.dueDate ? dueLabel(invoice.dueDate) : "No due date"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="tnum text-sm font-semibold">
                        {money(totals.balance)}
                      </p>
                      <StatusBadge status={totals.status} map={INVOICE_STATUS_TONE} />
                    </div>
                  </Link>
                ))
              )}
            </Card>
          </div>

          <div>
            <SectionHeader title="Upcoming deadlines" />
            <Card padded={false}>
              {upcoming.upcomingDeadlines.length === 0 &&
              upcoming.upcomingTasks.length === 0 ? (
                <EmptyState
                  title="Nothing due in the next two weeks"
                  hint="Deadlines and tasks show up here as they approach."
                />
              ) : (
                <>
                  {upcoming.upcomingDeadlines.slice(0, 4).map(({ project }) => (
                    <Link
                      key={project.id}
                      href={`/projects/${project.id}`}
                      className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-3.5 py-2.5 last:border-0 hover:bg-[var(--surface-2)]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{project.name}</p>
                        <p className="text-xs text-[var(--text-faint)]">
                          {project.client.name}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-xs ${
                          (project.targetDate?.getTime() ?? 0) < Date.now()
                            ? "text-[var(--red)]"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        {dueLabel(project.targetDate)}
                      </span>
                    </Link>
                  ))}
                  {upcoming.upcomingTasks.slice(0, 4).map((task) => (
                    <Link
                      key={task.id}
                      href={task.projectId ? `/projects/${task.projectId}` : "/tasks"}
                      className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-3.5 py-2.5 last:border-0 hover:bg-[var(--surface-2)]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm">{task.name}</p>
                        <p className="text-xs text-[var(--text-faint)]">
                          {task.project?.name ?? "No project"}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-[var(--text-muted)]">
                        {dueLabel(task.dueDate)}
                      </span>
                    </Link>
                  ))}
                </>
              )}
            </Card>
          </div>

          <div>
            <SectionHeader title="Client follow-ups" href="/communications" />
            <Card padded={false}>
              {upcoming.followUps.length === 0 ? (
                <EmptyState
                  title="No follow-ups scheduled"
                  hint="Set a next follow-up date on a client or lead to see it here."
                />
              ) : (
                upcoming.followUps.slice(0, 5).map((item, index) => (
                  <Link
                    key={`${item.kind}-${item.id}-${index}`}
                    href={
                      item.kind === "lead" ? "/leads" : `/clients/${item.id}`
                    }
                    className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-3.5 py-2.5 last:border-0 hover:bg-[var(--surface-2)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="truncate text-xs text-[var(--text-faint)]">
                        {item.company || item.kind}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-[var(--text-muted)]">
                      {dueLabel(item.date)}
                    </span>
                  </Link>
                ))
              )}
            </Card>
          </div>
        </section>
      </div>

      {/* ---------------- Charts ---------------- */}
      <section>
        <SectionHeader
          title="Trends"
          subtitle="Last 12 months"
          href="/analytics"
          linkLabel="Full analytics"
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-medium">Revenue &amp; profit</h3>
              <Link
                href="/analytics"
                className="text-xs text-[var(--text-faint)] hover:text-[var(--accent-text)]"
              >
                <ArrowUpRight size={14} />
              </Link>
            </div>
            <RevenueTrend data={charts.monthly} />
          </Card>

          <Card>
            <h3 className="mb-2 text-sm font-medium">Hours worked</h3>
            <HoursTrend data={charts.monthly} />
          </Card>

          <Card>
            <h3 className="mb-2 text-sm font-medium">Revenue by client</h3>
            {charts.revenueByClient.length ? (
              <HorizontalBars data={charts.revenueByClient} />
            ) : (
              <EmptyState title="No revenue recorded yet" />
            )}
          </Card>

          <Card>
            <h3 className="mb-2 text-sm font-medium">Revenue by project</h3>
            {charts.revenueByProject.length ? (
              <CategoryDonut data={charts.revenueByProject} />
            ) : (
              <EmptyState title="No project revenue yet" />
            )}
          </Card>

          <Card>
            <h3 className="mb-2 text-sm font-medium">
              Estimated vs actual hours
              <span className="block text-xs font-normal text-[var(--text-faint)] sm:ml-2 sm:inline">
                where estimates slipped
              </span>
            </h3>
            {charts.estimateAccuracy.length ? (
              <EstimateVsActual data={charts.estimateAccuracy} />
            ) : (
              <EmptyState title="Track time against estimates to see this" />
            )}
          </Card>

          <Card>
            <h3 className="mb-2 text-sm font-medium">Monthly expenses</h3>
            <ExpenseBars data={charts.monthly} />
          </Card>
        </div>
      </section>
    </div>
  );
}

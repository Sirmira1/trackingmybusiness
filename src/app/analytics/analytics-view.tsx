"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Download } from "lucide-react";
import type { getAnalytics } from "@/lib/queries";
import { hours as fmtHours, money, percent } from "@/lib/format";
import { PROJECT_STATUS_TONE } from "@/lib/constants";
import { Card, EmptyState, PageHeader, StatTile, StatusBadge } from "@/components/ui";
import { Segmented } from "@/components/filter-bar";
import {
  CategoryDonut,
  EstimateVsActual,
  ExpenseBars,
  HorizontalBars,
  HoursTrend,
  RevenueTrend,
} from "@/components/charts";

type Data = Awaited<ReturnType<typeof getAnalytics>>;

const RANGE_LABELS: Record<string, string> = {
  "30d": "30 days",
  "90d": "90 days",
  ytd: "Year to date",
  "12m": "12 months",
  all: "All time",
};

export function AnalyticsView({ data }: { data: Data }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const range = params.get("range") ?? "12m";
  const t = data.totals;

  const estimateRows = data.projectRows
    .filter((p) => p.estimatedHours > 0 && p.hoursWorked > 0)
    .sort((a, b) => b.hoursVariance - a.hoursVariance)
    .slice(0, 8)
    .map((p) => ({ name: p.name, estimated: p.estimatedHours, actual: p.hoursWorked }));

  const worstEstimates = data.projectRows
    .filter((p) => p.estimatedHours > 0 && p.hoursWorked > 0)
    .sort((a, b) => b.hoursVariance - a.hoursVariance)
    .slice(0, 5);

  const rateRows = data.projectRows
    .filter((p) => p.hoursWorked > 1 && p.comparableRate > 0)
    .sort((a, b) => a.comparableRate - b.comparableRate);

  return (
    <div>
      <PageHeader
        title="Analytics"
        subtitle="How the business is actually doing"
        actions={
          <>
            <a className="btn btn-ghost" href="/api/export?type=projects&format=csv">
              <Download size={14} /> Project data
            </a>
            <Segmented
              value={range}
              onChange={(value) => router.push(`${pathname}?range=${value}`)}
              options={Object.entries(RANGE_LABELS).map(([value, label]) => ({
                value,
                label,
              }))}
            />
          </>
        }
      />

      {/* ------------------------------- financial ------------------------------- */}
      <section className="mb-6">
        <h2 className="section-title mb-2">Financial</h2>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-6">
          <StatTile label="Revenue" value={money(t.revenue)} tone="green" />
          <StatTile label="Expenses" value={money(t.expenses)} tone="amber" />
          <StatTile
            label="Profit"
            value={money(t.profit)}
            tone={t.profit >= 0 ? "green" : "red"}
          />
          <StatTile label="Margin" value={percent(t.margin)} tone="cyan" />
          <StatTile
            label="Outstanding"
            value={money(t.outstanding)}
            tone={t.outstanding > 0 ? "amber" : "gray"}
          />
          <StatTile
            label="Overdue"
            value={money(t.overdue)}
            tone={t.overdue > 0 ? "red" : "gray"}
          />
        </div>
      </section>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-2 text-sm font-medium">Revenue, profit &amp; trend</h3>
          <RevenueTrend data={data.series} height={240} />
        </Card>
        <Card>
          <h3 className="mb-2 text-sm font-medium">Hours worked vs billable</h3>
          <HoursTrend data={data.series} height={240} showBillable />
        </Card>
      </div>

      {/* --------------------------------- time --------------------------------- */}
      <section className="mb-6">
        <h2 className="section-title mb-2">Time</h2>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-6">
          <StatTile label="Hours worked" value={fmtHours(t.hours, 1)} tone="cyan" />
          <StatTile label="Billable" value={fmtHours(t.billableHours, 1)} tone="green" />
          <StatTile
            label="Non-billable"
            value={fmtHours(t.nonBillableHours, 1)}
            tone="gray"
          />
          <StatTile label="Billable %" value={percent(t.billablePercent)} tone="violet" />
          <StatTile
            label="Effective rate"
            value={`${money(t.effectiveRate)}/h`}
            sub="Revenue ÷ hours"
            tone="blue"
          />
          <StatTile
            label="Avg hours / project"
            value={fmtHours(t.avgHoursPerProject, 0)}
          />
        </div>
      </section>

      {/* -------------------------------- clients -------------------------------- */}
      <section className="mb-6">
        <h2 className="section-title mb-2">Clients</h2>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-6">
          <StatTile label="Total clients" value={String(t.totalClients)} />
          <StatTile label="New in range" value={String(t.newClients)} tone="green" />
          <StatTile
            label="Returning"
            value={String(t.returningClients)}
            sub="More than one project"
            tone="cyan"
          />
          <StatTile label="Avg client value" value={money(t.avgClientValue)} tone="violet" />
          <StatTile
            label="Lead conversion"
            value={percent(t.leadConversion)}
            tone={t.leadConversion >= 50 ? "green" : "amber"}
          />
          <StatTile label="Pipeline" value={money(t.pipelineValue)} tone="blue" />
        </div>
      </section>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card>
          <h3 className="mb-2 text-sm font-medium">Revenue by client</h3>
          {data.clientRows.filter((c) => c.revenue > 0).length ? (
            <HorizontalBars
              data={data.clientRows
                .filter((c) => c.revenue > 0)
                .slice(0, 8)
                .map((c) => ({ name: c.name, value: c.revenue }))}
              height={230}
            />
          ) : (
            <EmptyState title="No client revenue yet" />
          )}
        </Card>
        <Card>
          <h3 className="mb-2 text-sm font-medium">Revenue by project</h3>
          {data.projectRows.filter((p) => p.collected > 0).length ? (
            <CategoryDonut
              data={data.projectRows
                .filter((p) => p.collected > 0)
                .slice(0, 6)
                .map((p) => ({ name: p.name, value: p.collected }))}
              height={250}
            />
          ) : (
            <EmptyState title="No project revenue yet" />
          )}
        </Card>
        <Card>
          <h3 className="mb-2 text-sm font-medium">Revenue by service</h3>
          {data.revenueByService.length ? (
            <HorizontalBars data={data.revenueByService} height={230} color="var(--violet)" />
          ) : (
            <EmptyState
              title="No service revenue"
              hint="Link projects to services to break revenue down this way."
            />
          )}
        </Card>
      </div>

      {/* -------------------------------- projects ------------------------------- */}
      <section className="mb-6">
        <h2 className="section-title mb-2">Projects</h2>
        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-6">
          <StatTile label="Completed" value={String(t.completedProjects)} tone="blue" />
          <StatTile label="Active" value={String(t.activeProjects)} tone="green" />
          <StatTile label="Avg project value" value={money(t.avgProjectValue)} />
          <StatTile
            label="Avg margin"
            value={percent(t.avgProjectMargin)}
            sub="Completed projects"
            tone="cyan"
          />
          <StatTile
            label="Avg duration"
            value={t.avgProjectDays ? `${t.avgProjectDays} days` : "—"}
          />
          <StatTile label="Avg hours" value={fmtHours(t.avgHoursPerProject, 0)} />
        </div>
      </section>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-1 text-sm font-medium">Estimated vs actual hours</h3>
          <p className="mb-2 text-xs text-[var(--text-muted)]">
            Projects that ran longest past their estimate
          </p>
          {estimateRows.length ? (
            <EstimateVsActual data={estimateRows} height={250} />
          ) : (
            <EmptyState title="Track time against estimates to see this" />
          )}
        </Card>
        <Card>
          <h3 className="mb-2 text-sm font-medium">Monthly expenses</h3>
          <ExpenseBars data={data.series} height={250} />
        </Card>
      </div>

      {/* --------------------------- undercharging table -------------------------- */}
      <div className="mb-6 grid gap-4 xl:grid-cols-2">
        <div className="min-w-0">
          <h2 className="section-title mb-2">
            Am I undercharging?
            <span className="ml-2 font-normal normal-case tracking-normal text-[var(--text-faint)]">
              projected rate while a project is open, actual once it is done
            </span>
          </h2>
          <Card padded={false}>
            {rateRows.length === 0 ? (
              <EmptyState title="Not enough tracked time yet" />
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th className="text-right">Revenue</th>
                      <th className="text-right">Hours</th>
                      <th className="text-right">Effective rate</th>
                      <th className="text-right">vs quoted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rateRows.slice(0, 10).map((project) => {
                      const gap = project.targetRate
                        ? ((project.comparableRate - project.targetRate) /
                            project.targetRate) *
                          100
                        : 0;
                      return (
                        <tr key={project.id}>
                          <td>
                            <Link
                              href={`/projects/${project.id}`}
                              className="link block max-w-[220px] truncate"
                            >
                              {project.name}
                            </Link>
                            <span className="text-xs text-[var(--text-faint)]">
                              {project.client}
                            </span>
                          </td>
                          <td className="tnum text-right">
                            {money(project.revenue, { cents: false })}
                          </td>
                          <td className="tnum text-right">{project.hoursWorked}</td>
                          <td className="tnum text-right font-medium">
                            {money(project.comparableRate, { cents: false })}/h
                          </td>
                          <td className="tnum text-right">
                            {project.targetRate ? (
                              <span
                                style={{
                                  color:
                                    gap < -20
                                      ? "var(--red)"
                                      : gap < 0
                                        ? "var(--amber)"
                                        : "var(--green)",
                                }}
                              >
                                {gap > 0 ? "+" : ""}
                                {gap.toFixed(0)}%
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="min-w-0">
          <h2 className="section-title mb-2">Worst estimates</h2>
          <Card padded={false}>
            {worstEstimates.length === 0 ? (
              <EmptyState title="No estimate data yet" />
            ) : (
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th className="text-right">Estimated</th>
                      <th className="text-right">Actual</th>
                      <th className="text-right">Over by</th>
                    </tr>
                  </thead>
                  <tbody>
                    {worstEstimates.map((project) => (
                      <tr key={project.id}>
                        <td>
                          <Link
                            href={`/projects/${project.id}`}
                            className="link block max-w-[220px] truncate"
                          >
                            {project.name}
                          </Link>
                        </td>
                        <td className="tnum text-right">{project.estimatedHours}h</td>
                        <td className="tnum text-right">{project.hoursWorked}h</td>
                        <td className="tnum text-right">
                          <span
                            style={{
                              color:
                                project.hoursVariance > 0
                                  ? "var(--red)"
                                  : "var(--green)",
                            }}
                          >
                            {project.hoursVariance > 0 ? "+" : ""}
                            {project.hoursVariance}h
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* ------------------------------ client table ----------------------------- */}
      <h2 className="section-title mb-2">Client value</h2>
      <Card padded={false}>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Client</th>
                <th>Status</th>
                <th className="text-right">Projects</th>
                <th className="text-right">Hours</th>
                <th className="text-right">Revenue</th>
                <th className="text-right">Outstanding</th>
                <th className="text-right">Effective rate</th>
              </tr>
            </thead>
            <tbody>
              {data.clientRows.map((client) => (
                <tr key={client.id}>
                  <td>
                    <Link href={`/clients/${client.id}`} className="link font-medium">
                      {client.name}
                    </Link>
                  </td>
                  <td>
                    <StatusBadge
                      status={client.status}
                      map={{
                        Active: "green",
                        Completed: "blue",
                        Inactive: "gray",
                        Lead: "violet",
                        "Potential Client": "cyan",
                      }}
                    />
                  </td>
                  <td className="tnum text-right">{client.projects}</td>
                  <td className="tnum text-right text-[var(--text-muted)]">
                    {client.hours}
                  </td>
                  <td className="tnum text-right font-medium">
                    {money(client.revenue, { cents: false })}
                  </td>
                  <td className="tnum text-right">
                    {client.outstanding > 0 ? (
                      <span className="text-[var(--amber)]">
                        {money(client.outstanding, { cents: false })}
                      </span>
                    ) : (
                      <span className="text-[var(--text-faint)]">—</span>
                    )}
                  </td>
                  <td className="tnum text-right">
                    {client.effectiveRate
                      ? `${money(client.effectiveRate, { cents: false })}/h`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ----------------------------- project table ----------------------------- */}
      <h2 className="section-title mb-2 mt-6">Project profitability</h2>
      <Card padded={false}>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Project</th>
                <th>Status</th>
                <th className="text-right">Value</th>
                <th className="text-right">Revenue</th>
                <th className="text-right">Expenses</th>
                <th className="text-right">Profit</th>
                <th className="text-right">Margin</th>
                <th className="text-right">Est. / actual</th>
                <th className="text-right">Eff. rate</th>
              </tr>
            </thead>
            <tbody>
              {data.projectRows.map((project) => (
                <tr key={project.id}>
                  <td>
                    <Link
                      href={`/projects/${project.id}`}
                      className="link block max-w-[220px] truncate font-medium"
                    >
                      {project.name}
                    </Link>
                    <span className="text-xs text-[var(--text-faint)]">
                      {project.client}
                    </span>
                  </td>
                  <td>
                    <StatusBadge status={project.status} map={PROJECT_STATUS_TONE} />
                  </td>
                  <td className="tnum text-right">
                    {money(project.contractValue, { cents: false })}
                  </td>
                  <td className="tnum text-right">
                    {money(project.revenue, { cents: false })}
                  </td>
                  <td className="tnum text-right text-[var(--text-muted)]">
                    {project.expenses ? money(project.expenses, { cents: false }) : "—"}
                  </td>
                  <td className="tnum text-right font-medium">
                    <span
                      style={{
                        color: project.profit >= 0 ? "var(--green)" : "var(--red)",
                      }}
                    >
                      {money(project.profit, { cents: false })}
                    </span>
                  </td>
                  <td className="tnum text-right">
                    {project.revenue > 0 ? `${project.margin}%` : "—"}
                  </td>
                  <td className="tnum text-right">
                    <span
                      className={
                        project.overEstimate ? "text-[var(--amber)]" : undefined
                      }
                    >
                      {project.estimatedHours || "—"} / {project.hoursWorked}
                    </span>
                  </td>
                  <td className="tnum text-right">
                    {project.comparableRate
                      ? `${money(project.comparableRate, { cents: false })}/h`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

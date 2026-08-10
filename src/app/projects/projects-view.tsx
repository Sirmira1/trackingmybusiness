"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Github, Globe, LayoutGrid, List } from "lucide-react";
import {
  OPEN_PROJECT_STATUSES,
  PRIORITIES,
  PRIORITY_TONE,
  PROJECT_STATUSES,
  PROJECT_STATUS_TONE,
} from "@/lib/constants";
import { dueLabel, fmtDate, money, splitTags } from "@/lib/format";
import type { ProjectStats } from "@/lib/calc";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Progress,
  StatTile,
  StatusBadge,
} from "@/components/ui";
import { FilterBar, Segmented, SortHeader } from "@/components/filter-bar";
import { NewButton } from "@/components/entity-form";

export type ProjectRow = {
  id: string;
  name: string;
  clientName: string;
  clientId: string;
  status: string;
  priority: string;
  billingType: string;
  technologies: string;
  targetDate: Date | null;
  startDate: Date | null;
  repoUrl: string | null;
  productionUrl: string | null;
  openTasks: number;
  taskCount: number;
  stats: ProjectStats;
  [key: string]: unknown;
};

type SortField = "name" | "targetDate" | "contractValue" | "outstanding" | "progress" | "margin";

export function ProjectsView({ rows }: { rows: ProjectRow[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [client, setClient] = useState("");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [showClosed, setShowClosed] = useState(false);
  const [sort, setSort] = useState<{ field: SortField; dir: "asc" | "desc" }>({
    field: "targetDate",
    dir: "asc",
  });

  const clientNames = useMemo(
    () => [...new Set(rows.map((r) => r.clientName))].sort(),
    [rows],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const result = rows.filter((row) => {
      if (!showClosed && !status && !OPEN_PROJECT_STATUSES.includes(row.status)) return false;
      if (status && row.status !== status) return false;
      if (priority && row.priority !== priority) return false;
      if (client && row.clientName !== client) return false;
      if (!term) return true;
      return [row.name, row.clientName, row.technologies, row.description]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });

    const dir = sort.dir === "asc" ? 1 : -1;
    return result.sort((a, b) => {
      switch (sort.field) {
        case "name":
          return a.name.localeCompare(b.name) * dir;
        case "targetDate":
          return (
            ((a.targetDate?.getTime() ?? Number.MAX_SAFE_INTEGER) -
              (b.targetDate?.getTime() ?? Number.MAX_SAFE_INTEGER)) * dir
          );
        default:
          return (
            ((a.stats[sort.field] as number) - (b.stats[sort.field] as number)) * dir
          );
      }
    });
  }, [rows, search, status, priority, client, showClosed, sort]);

  const toggleSort = (field: SortField) =>
    setSort((s) => ({
      field,
      dir: s.field === field && s.dir === "asc" ? "desc" : "asc",
    }));

  const totals = useMemo(() => {
    const open = rows.filter((r) => OPEN_PROJECT_STATUSES.includes(r.status));
    return {
      active: open.length,
      value: open.reduce((s, r) => s + r.stats.contractValue, 0),
      outstanding: rows.reduce((s, r) => s + r.stats.outstanding, 0),
      unbilled: open.reduce((s, r) => s + r.stats.unbilled, 0),
      overdue: rows.filter((r) => r.stats.isOverdue).length,
    };
  }, [rows]);

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle={`${totals.active} active · ${money(totals.value)} under contract`}
        actions={
          <>
            <a className="btn btn-ghost" href="/api/export?type=projects&format=csv">
              Export
            </a>
            <NewButton entity="project" />
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-5">
        <StatTile label="Active projects" value={String(totals.active)} tone="violet" />
        <StatTile
          label="Under contract"
          value={money(totals.value, { cents: false })}
          tone="blue"
        />
        <StatTile
          label="Not yet invoiced"
          value={money(totals.unbilled, { cents: false })}
          tone="amber"
        />
        <StatTile
          label="Outstanding"
          value={money(totals.outstanding, { cents: false })}
          tone={totals.outstanding > 0 ? "amber" : "gray"}
        />
        <StatTile
          label="Past deadline"
          value={String(totals.overdue)}
          tone={totals.overdue > 0 ? "red" : "green"}
        />
      </div>

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search projects, clients, tech…"
        filters={[
          { label: "Status", value: status, options: PROJECT_STATUSES, onChange: setStatus },
          { label: "Priority", value: priority, options: PRIORITIES, onChange: setPriority },
          { label: "Client", value: client, options: clientNames, onChange: setClient },
        ]}
        right={
          <>
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <input
                type="checkbox"
                className="h-3.5 w-3.5 accent-[var(--accent)]"
                checked={showClosed}
                onChange={(e) => setShowClosed(e.target.checked)}
              />
              Show closed
            </label>
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: "cards", label: <LayoutGrid size={13} /> },
                { value: "table", label: <List size={13} /> },
              ]}
            />
          </>
        }
      />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No projects match"
            hint="Adjust the filters, or start a new project."
            action={<NewButton entity="project" />}
          />
        </Card>
      ) : view === "cards" ? (
        <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((row) => (
            <Link key={row.id} href={`/projects/${row.id}`} className="card card-hover p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{row.name}</p>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {row.clientName}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {row.repoUrl && (
                    <Github size={13} className="text-[var(--text-faint)]" />
                  )}
                  {row.productionUrl && (
                    <Globe size={13} className="text-[var(--text-faint)]" />
                  )}
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={row.status} map={PROJECT_STATUS_TONE} />
                <Badge tone={PRIORITY_TONE[row.priority]}>{row.priority}</Badge>
                {row.targetDate && (
                  <span
                    className={`text-xs ${
                      row.stats.isOverdue
                        ? "text-[var(--red)]"
                        : "text-[var(--text-faint)]"
                    }`}
                  >
                    {dueLabel(row.targetDate)}
                  </span>
                )}
              </div>

              <div className="mt-3">
                <Progress value={row.stats.progress} showLabel />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[var(--border)] pt-3 text-sm">
                <Line
                  label="Hours"
                  value={`${row.stats.hoursWorked} / ${row.stats.estimatedHours || "—"}`}
                  tone={row.stats.overEstimate ? "amber" : undefined}
                />
                <Line label="Value" value={money(row.stats.contractValue, { cents: false })} />
                <Line
                  label="Paid"
                  value={money(row.stats.collected, { cents: false })}
                  tone="green"
                />
                <Line
                  label="Outstanding"
                  value={money(row.stats.outstanding, { cents: false })}
                  tone={row.stats.outstanding > 0 ? "amber" : undefined}
                />
              </div>

              {splitTags(row.technologies).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {splitTags(row.technologies).slice(0, 5).map((tech) => (
                    <span key={tech} className="chip">
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <Card padded={false}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <SortHeader label="Project" field="name" sort={sort} onSort={toggleSort} />
                  <th>Status</th>
                  <SortHeader
                    label="Progress"
                    field="progress"
                    sort={sort}
                    onSort={toggleSort}
                  />
                  <SortHeader
                    label="Deadline"
                    field="targetDate"
                    sort={sort}
                    onSort={toggleSort}
                  />
                  <th className="text-right">Est. hrs</th>
                  <th className="text-right">Actual</th>
                  <SortHeader
                    label="Value"
                    field="contractValue"
                    sort={sort}
                    onSort={toggleSort}
                    align="right"
                  />
                  <th className="text-right">Paid</th>
                  <SortHeader
                    label="Owing"
                    field="outstanding"
                    sort={sort}
                    onSort={toggleSort}
                    align="right"
                  />
                  <th className="text-right">Eff. rate</th>
                  <SortHeader
                    label="Margin"
                    field="margin"
                    sort={sort}
                    onSort={toggleSort}
                    align="right"
                  />
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Link href={`/projects/${row.id}`} className="link">
                        <span className="block max-w-[240px] truncate font-medium">
                          {row.name}
                        </span>
                        <span className="block text-xs text-[var(--text-faint)]">
                          {row.clientName}
                        </span>
                      </Link>
                    </td>
                    <td>
                      <StatusBadge status={row.status} map={PROJECT_STATUS_TONE} />
                    </td>
                    <td className="w-[120px]">
                      <Progress value={row.stats.progress} showLabel />
                    </td>
                    <td
                      className={
                        row.stats.isOverdue ? "text-[var(--red)]" : "text-[var(--text-muted)]"
                      }
                    >
                      {row.targetDate ? fmtDate(row.targetDate, "MMM d, yy") : "—"}
                    </td>
                    <td className="tnum text-right text-[var(--text-muted)]">
                      {row.stats.estimatedHours || "—"}
                    </td>
                    <td
                      className={`tnum text-right ${
                        row.stats.overEstimate ? "text-[var(--amber)]" : ""
                      }`}
                    >
                      {row.stats.hoursWorked}
                    </td>
                    <td className="tnum text-right font-medium">
                      {money(row.stats.contractValue, { cents: false })}
                    </td>
                    <td className="tnum text-right text-[var(--green)]">
                      {money(row.stats.collected, { cents: false })}
                    </td>
                    <td className="tnum text-right">
                      {row.stats.outstanding > 0 ? (
                        <span className="text-[var(--amber)]">
                          {money(row.stats.outstanding, { cents: false })}
                        </span>
                      ) : (
                        <span className="text-[var(--text-faint)]">—</span>
                      )}
                    </td>
                    <td className="tnum text-right">
                      {row.stats.effectiveRate
                        ? money(row.stats.effectiveRate, { cents: false })
                        : "—"}
                    </td>
                    <td className="tnum text-right">
                      {row.stats.revenue > 0 ? (
                        <span
                          style={{
                            color:
                              row.stats.margin >= 60
                                ? "var(--green)"
                                : row.stats.margin >= 30
                                  ? "var(--amber)"
                                  : "var(--red)",
                          }}
                        >
                          {row.stats.margin}%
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
        </Card>
      )}
    </div>
  );
}

function Line({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "green" | "amber";
}) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className="text-xs text-[var(--text-faint)]">{label}</span>
      <span
        className="tnum text-sm"
        style={{
          color:
            tone === "green"
              ? "var(--green)"
              : tone === "amber"
                ? "var(--amber)"
                : undefined,
        }}
      >
        {value}
      </span>
    </div>
  );
}

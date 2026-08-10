"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CalendarRange, Download, List, Play, Plus } from "lucide-react";
import { duration, fmtDate, money } from "@/lib/format";
import { logTime } from "@/lib/actions";
import { Badge, Card, EmptyState, PageHeader, StatTile } from "@/components/ui";
import { FilterBar, Segmented } from "@/components/filter-bar";
import { useApp } from "@/components/context";
import {
  PausedTimerCard,
  StartTimerButton,
  parseDuration,
} from "@/components/timer-widget";

type Entry = {
  id: string;
  date: Date;
  minutes: number;
  description: string | null;
  billable: boolean;
  invoiced: boolean;
  rate: number | null;
  running: boolean;
  accumulatedSec: number;
  projectId: string | null;
  projectName: string | null;
  clientName: string | null;
  taskId: string | null;
  taskName: string | null;
  startedAt: Date | null;
  endedAt: Date | null;
};

export function TimeView({
  entries,
  totals,
  pausedTimers,
}: {
  entries: Entry[];
  totals: {
    todayMinutes: number;
    weekMinutes: number;
    monthMinutes: number;
    weekValue: number;
    monthValue: number;
    billableMonth: number;
    uninvoicedValue: number;
  };
  pausedTimers: { id: string; accumulatedSec: number; description: string | null }[];
}) {
  const app = useApp();
  const [view, setView] = useState<"entries" | "timesheet">("entries");
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [billableFilter, setBillableFilter] = useState("");

  const projectNames = useMemo(
    () => [...new Set(entries.map((e) => e.projectName).filter(Boolean))].sort() as string[],
    [entries],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (projectFilter && entry.projectName !== projectFilter) return false;
      if (billableFilter === "Billable" && !entry.billable) return false;
      if (billableFilter === "Non-billable" && entry.billable) return false;
      if (billableFilter === "Not invoiced" && (entry.invoiced || !entry.billable))
        return false;
      if (!term) return true;
      return [entry.description, entry.projectName, entry.taskName, entry.clientName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [entries, search, projectFilter, billableFilter]);

  const grouped = useMemo(() => {
    const map = new Map<string, Entry[]>();
    for (const entry of filtered) {
      const key = entry.date.toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(entry);
    }
    return [...map.entries()];
  }, [filtered]);

  return (
    <div>
      <PageHeader
        title="Time tracking"
        subtitle={`${duration(totals.todayMinutes)} today · ${duration(totals.weekMinutes)} this week`}
        actions={
          <>
            <a className="btn btn-ghost" href="/api/export?type=time&format=csv">
              <Download size={14} /> CSV
            </a>
            <button
              className="btn btn-ghost"
              onClick={() => app.openEntity("timeEntry")}
            >
              <Plus size={14} /> Manual entry
            </button>
            <StartTimerButton className="btn btn-primary" label="Start timer" />
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-6">
        <StatTile label="Today" value={duration(totals.todayMinutes)} tone="cyan" />
        <StatTile
          label="This week"
          value={duration(totals.weekMinutes)}
          sub={`${money(totals.weekValue)} billable`}
          tone="blue"
        />
        <StatTile
          label="This month"
          value={duration(totals.monthMinutes)}
          sub={`${money(totals.monthValue)} billable`}
          tone="violet"
        />
        <StatTile
          label="Billable %"
          value={
            totals.monthMinutes
              ? `${Math.round((totals.billableMonth / totals.monthMinutes) * 100)}%`
              : "—"
          }
          sub="This month"
          tone="green"
        />
        <StatTile
          label="Not yet invoiced"
          value={money(totals.uninvoicedValue)}
          tone="amber"
          sub="Billable time"
        />
        <StatTile
          label="Entries"
          value={String(entries.length)}
          sub="Most recent 500"
        />
      </div>

      {pausedTimers.length > 0 && (
        <div className="mb-4 space-y-2">
          {pausedTimers.map((timer) => (
            <PausedTimerCard key={timer.id} entry={timer} />
          ))}
        </div>
      )}

      <QuickLogBar />

      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Search descriptions, projects, tasks…"
        filters={[
          {
            label: "Project",
            value: projectFilter,
            options: projectNames,
            onChange: setProjectFilter,
          },
          {
            label: "Type",
            value: billableFilter,
            options: ["Billable", "Non-billable", "Not invoiced"],
            onChange: setBillableFilter,
            allLabel: "All time",
          },
        ]}
        right={
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "entries", label: <List size={13} /> },
              { value: "timesheet", label: <CalendarRange size={13} /> },
            ]}
          />
        }
      />

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            title="No time entries"
            hint="Start a timer or log time you already worked — it takes about five seconds."
            action={<StartTimerButton className="btn btn-primary" />}
          />
        </Card>
      ) : view === "timesheet" ? (
        <Timesheet entries={filtered} />
      ) : (
        <div className="space-y-4">
          {grouped.map(([day, dayEntries]) => {
            const dayMinutes = dayEntries.reduce((s, e) => s + e.minutes, 0);
            return (
              <div key={day}>
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <h3 className="text-sm font-semibold">
                    {fmtDate(new Date(day), "EEEE, MMM d")}
                  </h3>
                  <span className="tnum text-sm text-[var(--text-muted)]">
                    {duration(dayMinutes)}
                  </span>
                </div>
                <Card padded={false}>
                  {dayEntries.map((entry) => (
                    <button
                      key={entry.id}
                      onClick={() => app.openEntity("timeEntry", { record: entry })}
                      className="flex w-full items-center gap-3 border-b border-[var(--border)] px-3.5 py-2.5 text-left last:border-0 hover:bg-[var(--surface-2)]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">
                          {entry.description || "Untitled entry"}
                        </p>
                        <p className="truncate text-xs text-[var(--text-faint)]">
                          {entry.projectName ?? "No project"}
                          {entry.taskName ? ` · ${entry.taskName}` : ""}
                          {entry.clientName ? ` · ${entry.clientName}` : ""}
                        </p>
                      </div>
                      {!entry.billable && <Badge tone="gray">Internal</Badge>}
                      {entry.billable && entry.invoiced && (
                        <Badge tone="blue">Invoiced</Badge>
                      )}
                      {entry.billable && !entry.invoiced && (
                        <Badge tone="green">Billable</Badge>
                      )}
                      <span className="mono w-16 shrink-0 text-right text-sm">
                        {duration(entry.minutes)}
                      </span>
                    </button>
                  ))}
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Project → duration → description, then Enter. Nothing else in the way. */
function QuickLogBar() {
  const app = useApp();
  const router = useRouter();
  const [projectId, setProjectId] = useState("");
  const [taskId, setTaskId] = useState("");
  const [durationText, setDurationText] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const minutes = parseDuration(durationText);
  const tasks = app.options.task.filter((t) => !projectId || t.parent === projectId);

  function submit() {
    if (!projectId) return setError("Pick a project");
    if (minutes <= 0) return setError("Enter a duration like 2h 30m");
    setError(null);
    startTransition(async () => {
      const result = await logTime({
        projectId,
        taskId: taskId || null,
        minutes,
        description,
      });
      if (!result.ok) return setError(result.error ?? "Could not log time");
      setDurationText("");
      setDescription("");
      router.refresh();
    });
  }

  return (
    <Card className="mb-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[160px] flex-1">
          <label className="label">Project</label>
          <select
            className="input"
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              setTaskId("");
            }}
          >
            <option value="">Select…</option>
            {app.options.project.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-[140px] flex-1">
          <label className="label">Task</label>
          <select
            className="input"
            value={taskId}
            onChange={(e) => setTaskId(e.target.value)}
          >
            <option value="">None</option>
            {tasks.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="w-28">
          <label className="label">Duration</label>
          <input
            className="input tnum"
            placeholder="2h 30m"
            value={durationText}
            onChange={(e) => setDurationText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
        </div>
        <div className="min-w-[180px] flex-[2]">
          <label className="label">What did you do?</label>
          <input
            className="input"
            placeholder="Fixed the checkout webhook"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
        </div>
        <button className="btn btn-primary" onClick={submit} disabled={pending}>
          <Plus size={14} />
          Log{minutes > 0 ? ` ${duration(minutes)}` : ""}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-[var(--red)]">{error}</p>}
    </Card>
  );
}

/** Days across, projects down — a familiar weekly timesheet. */
function Timesheet({ entries }: { entries: Entry[] }) {
  const [weekOffset, setWeekOffset] = useState(0);

  const { days, rows, dayTotals, weekTotal } = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + weekOffset * 7);

    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
    const end = new Date(days[6]);
    end.setHours(23, 59, 59, 999);

    const inWeek = entries.filter((e) => e.date >= start && e.date <= end);
    const byProject = new Map<string, number[]>();

    for (const entry of inWeek) {
      const key = entry.projectName ?? "No project";
      if (!byProject.has(key)) byProject.set(key, Array(7).fill(0));
      const index = Math.floor(
        (new Date(entry.date).setHours(0, 0, 0, 0) - start.getTime()) / 86_400_000,
      );
      if (index >= 0 && index < 7) byProject.get(key)![index] += entry.minutes;
    }

    const rows = [...byProject.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const dayTotals = days.map((_, i) =>
      rows.reduce((sum, [, minutes]) => sum + minutes[i], 0),
    );

    return {
      days,
      rows,
      dayTotals,
      weekTotal: dayTotals.reduce((s, m) => s + m, 0),
    };
  }, [entries, weekOffset]);

  return (
    <Card padded={false}>
      <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset((w) => w - 1)}>
            ←
          </button>
          <span className="text-sm font-medium">
            {fmtDate(days[0], "MMM d")} – {fmtDate(days[6], "MMM d, yyyy")}
          </span>
          <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset((w) => w + 1)}>
            →
          </button>
          {weekOffset !== 0 && (
            <button className="btn btn-ghost btn-sm" onClick={() => setWeekOffset(0)}>
              This week
            </button>
          )}
        </div>
        <span className="tnum text-sm font-semibold">{duration(weekTotal)}</span>
      </div>

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Project</th>
              {days.map((day) => (
                <th key={day.toISOString()} className="text-right">
                  {fmtDate(day, "EEE d")}
                </th>
              ))}
              <th className="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="text-center text-[var(--text-faint)]">
                  No time logged this week.
                </td>
              </tr>
            )}
            {rows.map(([project, minutes]) => (
              <tr key={project}>
                <td className="max-w-[240px] truncate font-medium">{project}</td>
                {minutes.map((value, index) => (
                  <td key={index} className="tnum text-right">
                    {value > 0 ? (
                      duration(value)
                    ) : (
                      <span className="text-[var(--text-faint)]">—</span>
                    )}
                  </td>
                ))}
                <td className="tnum text-right font-semibold">
                  {duration(minutes.reduce((s, m) => s + m, 0))}
                </td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr>
                <td className="font-semibold">Total</td>
                {dayTotals.map((value, index) => (
                  <td key={index} className="tnum text-right font-semibold">
                    {value > 0 ? duration(value) : "—"}
                  </td>
                ))}
                <td className="tnum text-right font-semibold text-[var(--accent-text)]">
                  {duration(weekTotal)}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </Card>
  );
}

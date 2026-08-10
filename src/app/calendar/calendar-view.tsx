"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fmtDate, fmtTime } from "@/lib/format";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { Segmented } from "@/components/filter-bar";
import { NewButton } from "@/components/entity-form";
import { useApp } from "@/components/context";

export type CalendarItem = {
  id: string;
  kind: "event" | "deadline" | "task" | "invoice" | "followup" | "recurring";
  title: string;
  subtitle: string;
  date: Date;
  allDay: boolean;
  href: string;
  type: string;
  recordId?: string;
};

const KIND_TONE: Record<CalendarItem["kind"], "violet" | "red" | "blue" | "amber" | "cyan" | "green"> =
  {
    event: "violet",
    deadline: "red",
    task: "blue",
    invoice: "amber",
    followup: "cyan",
    recurring: "green",
  };

const KIND_COLOR: Record<CalendarItem["kind"], string> = {
  event: "var(--violet)",
  deadline: "var(--red)",
  task: "var(--blue)",
  invoice: "var(--amber)",
  followup: "var(--cyan)",
  recurring: "var(--green)",
};

const KIND_LABEL: Record<CalendarItem["kind"], string> = {
  event: "Events",
  deadline: "Project deadlines",
  task: "Tasks",
  invoice: "Invoices",
  followup: "Follow-ups",
  recurring: "Recurring billing",
};

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

export function CalendarView({ items }: { items: CalendarItem[] }) {
  const app = useApp();
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [hidden, setHidden] = useState<Set<CalendarItem["kind"]>>(new Set());

  const visible = useMemo(
    () => items.filter((item) => !hidden.has(item.kind)),
    [items, hidden],
  );

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    for (const item of visible) {
      const key = dayKey(new Date(item.date));
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    for (const list of map.values()) {
      list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }
    return map;
  }, [visible]);

  function shift(direction: number) {
    const next = new Date(cursor);
    if (view === "month") next.setMonth(next.getMonth() + direction);
    else if (view === "week") next.setDate(next.getDate() + direction * 7);
    else next.setDate(next.getDate() + direction);
    setCursor(next);
  }

  function toggleKind(kind: CalendarItem["kind"]) {
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });
  }

  const title =
    view === "month"
      ? cursor.toLocaleDateString("en-CA", { month: "long", year: "numeric" })
      : view === "week"
        ? `Week of ${fmtDate(startOfWeekLocal(cursor), "MMM d, yyyy")}`
        : fmtDate(cursor, "EEEE, MMMM d, yyyy");

  return (
    <div>
      <PageHeader
        title="Calendar"
        subtitle="Deadlines, tasks, invoices, follow-ups and recurring billing in one place"
        actions={<NewButton entity="calendarEvent" label="New event" />}
      />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button className="btn btn-ghost btn-sm" onClick={() => shift(-1)}>
            <ChevronLeft size={15} />
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => setCursor(new Date())}>
            Today
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => shift(1)}>
            <ChevronRight size={15} />
          </button>
          <span className="ml-2 text-sm font-semibold">{title}</span>
        </div>
        <Segmented
          value={view}
          onChange={setView}
          options={[
            { value: "month", label: "Month" },
            { value: "week", label: "Week" },
            { value: "day", label: "Day" },
          ]}
        />
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {(Object.keys(KIND_LABEL) as CalendarItem["kind"][]).map((kind) => (
          <button
            key={kind}
            onClick={() => toggleKind(kind)}
            className={`chip ${hidden.has(kind) ? "opacity-40" : ""}`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: KIND_COLOR[kind] }}
            />
            {KIND_LABEL[kind]}
          </button>
        ))}
      </div>

      {view === "month" && <MonthGrid cursor={cursor} byDay={byDay} onPick={setCursor} />}
      {view === "week" && <WeekList cursor={cursor} byDay={byDay} />}
      {view === "day" && (
        <DayList
          date={cursor}
          items={byDay.get(dayKey(cursor)) ?? []}
          onNewEvent={() =>
            app.openEntity("calendarEvent", {
              defaults: { start: cursor.toISOString() },
            })
          }
        />
      )}
    </div>
  );
}

function startOfWeekLocal(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function MonthGrid({
  cursor,
  byDay,
  onPick,
}: {
  cursor: Date;
  byDay: Map<string, CalendarItem[]>;
  onPick: (date: Date) => void;
}) {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const gridStart = startOfWeekLocal(first);
  const days = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    return d;
  });
  const todayKey = dayKey(new Date());

  return (
    <Card padded={false} className="overflow-hidden">
      <div className="grid grid-cols-7 border-b border-[var(--border)]">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => (
          <div
            key={label}
            className="px-2 py-1.5 text-center text-[0.65rem] font-semibold uppercase tracking-wider text-[var(--text-faint)]"
          >
            {label}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const key = dayKey(day);
          const dayItems = byDay.get(key) ?? [];
          const otherMonth = day.getMonth() !== cursor.getMonth();
          const isToday = key === todayKey;
          return (
            <button
              key={key}
              onClick={() => onPick(day)}
              className={`min-h-[92px] border-b border-r border-[var(--border)] p-1.5 text-left align-top hover:bg-[var(--surface-2)] ${
                otherMonth ? "opacity-40" : ""
              }`}
            >
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                  isToday
                    ? "bg-[var(--accent)] font-semibold text-white"
                    : "text-[var(--text-muted)]"
                }`}
              >
                {day.getDate()}
              </span>
              <div className="mt-1 space-y-0.5">
                {dayItems.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-1 truncate rounded px-1 py-0.5 text-[0.65rem]"
                    style={{
                      background: `color-mix(in srgb, ${KIND_COLOR[item.kind]} 14%, transparent)`,
                      color: KIND_COLOR[item.kind],
                    }}
                    title={`${item.title} — ${item.subtitle}`}
                  >
                    <span className="truncate">{item.title}</span>
                  </div>
                ))}
                {dayItems.length > 3 && (
                  <div className="px-1 text-[0.62rem] text-[var(--text-faint)]">
                    +{dayItems.length - 3} more
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

function WeekList({
  cursor,
  byDay,
}: {
  cursor: Date;
  byDay: Map<string, CalendarItem[]>;
}) {
  const start = startOfWeekLocal(cursor);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
  const todayKey = dayKey(new Date());

  return (
    <div className="grid gap-2.5 lg:grid-cols-7">
      {days.map((day) => {
        const key = dayKey(day);
        const items = byDay.get(key) ?? [];
        return (
          <Card key={key} padded={false} className={key === todayKey ? "border-[var(--accent)]" : ""}>
            <div className="border-b border-[var(--border)] px-3 py-2">
              <p className="text-xs font-semibold">{fmtDate(day, "EEE")}</p>
              <p className="text-[0.68rem] text-[var(--text-faint)]">
                {fmtDate(day, "MMM d")}
              </p>
            </div>
            <div className="space-y-1.5 p-2">
              {items.length === 0 && (
                <p className="px-1 py-2 text-[0.68rem] text-[var(--text-faint)]">
                  Nothing scheduled
                </p>
              )}
              {items.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="block rounded-md px-1.5 py-1"
                  style={{
                    background: `color-mix(in srgb, ${KIND_COLOR[item.kind]} 12%, transparent)`,
                  }}
                >
                  <p
                    className="truncate text-[0.7rem] font-medium"
                    style={{ color: KIND_COLOR[item.kind] }}
                  >
                    {item.title}
                  </p>
                  <p className="truncate text-[0.62rem] text-[var(--text-faint)]">
                    {item.allDay ? item.type : fmtTime(item.date)}
                  </p>
                </Link>
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function DayList({
  date,
  items,
  onNewEvent,
}: {
  date: Date;
  items: CalendarItem[];
  onNewEvent: () => void;
}) {
  return (
    <Card padded={false}>
      <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
        <span className="text-sm font-semibold">{fmtDate(date, "EEEE, MMMM d")}</span>
        <button className="btn btn-ghost btn-sm" onClick={onNewEvent}>
          Add event
        </button>
      </div>
      {items.length === 0 ? (
        <EmptyState
          title="Nothing scheduled"
          hint="Deadlines, invoices and follow-ups on this date would show up here."
        />
      ) : (
        items.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className="flex items-center gap-3 border-b border-[var(--border)] px-3.5 py-2.5 last:border-0 hover:bg-[var(--surface-2)]"
          >
            <span
              className="h-8 w-1 rounded-full"
              style={{ background: KIND_COLOR[item.kind] }}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{item.title}</p>
              <p className="truncate text-xs text-[var(--text-muted)]">{item.subtitle}</p>
            </div>
            <div className="text-right">
              <Badge tone={KIND_TONE[item.kind]}>{item.type}</Badge>
              {!item.allDay && (
                <p className="mt-1 text-[0.68rem] text-[var(--text-faint)]">
                  {fmtTime(item.date)}
                </p>
              )}
            </div>
          </Link>
        ))
      )}
    </Card>
  );
}

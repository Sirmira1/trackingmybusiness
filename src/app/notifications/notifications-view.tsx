"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { Alert } from "@/lib/queries";
import { fmtDate } from "@/lib/format";
import { saveSettings } from "@/lib/actions";
import { Badge, Card, EmptyState, PageHeader, StatTile } from "@/components/ui";
import { Segmented } from "@/components/filter-bar";

const TYPE_LABELS: Record<string, string> = {
  invoice_overdue: "Overdue invoices",
  invoice_due: "Invoices due soon",
  deadline: "Project deadlines",
  task: "Overdue tasks",
  quote_expiring: "Quotes about to expire",
  follow_up: "Client follow-ups",
  recurring: "Recurring billing",
};

const SEVERITY_ICON = {
  danger: AlertTriangle,
  warning: AlertTriangle,
  info: Info,
};

const SEVERITY_COLOR = {
  danger: "var(--red)",
  warning: "var(--amber)",
  info: "var(--blue)",
};

export function NotificationsView({
  alerts,
  prefs,
}: {
  alerts: Alert[];
  prefs: Record<string, boolean>;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "danger" | "warning" | "info">("all");
  const [preferences, setPreferences] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const key of Object.keys(TYPE_LABELS)) initial[key] = prefs[key] !== false;
    return initial;
  });
  const [pending, startTransition] = useTransition();

  const enabled = useMemo(
    () => alerts.filter((alert) => preferences[alert.type] !== false),
    [alerts, preferences],
  );

  const filtered = useMemo(
    () => (filter === "all" ? enabled : enabled.filter((a) => a.severity === filter)),
    [enabled, filter],
  );

  function togglePref(key: string) {
    const next = { ...preferences, [key]: !preferences[key] };
    setPreferences(next);
    startTransition(async () => {
      await saveSettings({ notificationPrefs: JSON.stringify(next) });
      router.refresh();
    });
  }

  const counts = {
    danger: enabled.filter((a) => a.severity === "danger").length,
    warning: enabled.filter((a) => a.severity === "warning").length,
    info: enabled.filter((a) => a.severity === "info").length,
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Everything the app thinks needs your attention right now"
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile label="Total" value={String(enabled.length)} />
        <StatTile
          label="Urgent"
          value={String(counts.danger)}
          tone={counts.danger ? "red" : "green"}
        />
        <StatTile
          label="Warnings"
          value={String(counts.warning)}
          tone={counts.warning ? "amber" : "gray"}
        />
        <StatTile label="For information" value={String(counts.info)} tone="blue" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          <div className="mb-3 flex justify-end">
            <Segmented
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "All" },
                { value: "danger", label: "Urgent" },
                { value: "warning", label: "Warnings" },
                { value: "info", label: "Info" },
              ]}
            />
          </div>

          {filtered.length === 0 ? (
            <Card>
              <EmptyState
                icon={<CheckCircle2 size={22} className="text-[var(--green)]" />}
                title="Nothing needs attention"
                hint="No overdue invoices, no missed deadlines, no forgotten follow-ups."
              />
            </Card>
          ) : (
            <Card padded={false}>
              {filtered.map((alert) => {
                const Icon = SEVERITY_ICON[alert.severity];
                return (
                  <Link
                    key={alert.id}
                    href={alert.link}
                    className="flex items-start gap-3 border-b border-[var(--border)] px-3.5 py-3 last:border-0 hover:bg-[var(--surface-2)]"
                  >
                    <Icon
                      size={16}
                      className="mt-0.5 shrink-0"
                      style={{ color: SEVERITY_COLOR[alert.severity] }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{alert.title}</p>
                      <p className="truncate text-xs text-[var(--text-muted)]">
                        {alert.body}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <Badge
                        tone={
                          alert.severity === "danger"
                            ? "red"
                            : alert.severity === "warning"
                              ? "amber"
                              : "blue"
                        }
                      >
                        {TYPE_LABELS[alert.type] ?? alert.type}
                      </Badge>
                      {alert.date && (
                        <p className="mt-1 text-[0.68rem] text-[var(--text-faint)]">
                          {fmtDate(alert.date)}
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </Card>
          )}
        </div>

        <aside>
          <Card>
            <h3 className="section-title mb-3">What to notify me about</h3>
            <div className="space-y-2">
              {Object.entries(TYPE_LABELS).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between gap-3 text-sm"
                >
                  <span className="text-[var(--text-muted)]">{label}</span>
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--accent)]"
                    checked={preferences[key] !== false}
                    onChange={() => togglePref(key)}
                    disabled={pending}
                  />
                </label>
              ))}
            </div>
            <p className="mt-3 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-faint)]">
              Notifications are worked out from your live data, so they are never stale.
              Turning one off hides it from the bell and this page.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}

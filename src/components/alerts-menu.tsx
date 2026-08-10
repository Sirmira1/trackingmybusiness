"use client";

import Link from "next/link";
import { AlertTriangle, Bell, CheckCircle2, Info } from "lucide-react";
import type { Alert } from "@/lib/queries";
import { fmtDate } from "@/lib/format";

const ICONS = {
  danger: AlertTriangle,
  warning: AlertTriangle,
  info: Info,
};

const COLORS = {
  danger: "var(--red)",
  warning: "var(--amber)",
  info: "var(--blue)",
};

export function AlertsMenu({
  alerts,
  onClose,
}: {
  alerts: Alert[];
  onClose: () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="anim-pop absolute right-0 z-50 mt-1.5 max-h-[70vh] w-[330px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-lg)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-3 py-2.5">
          <span className="text-sm font-semibold">Needs attention</span>
          <span className="text-xs text-[var(--text-faint)]">{alerts.length}</span>
        </div>
        <div className="max-h-[58vh] overflow-y-auto">
          {alerts.length === 0 && (
            <div className="flex flex-col items-center gap-1.5 px-4 py-8 text-center">
              <CheckCircle2 size={20} className="text-[var(--green)]" />
              <p className="text-sm text-[var(--text)]">All clear</p>
              <p className="text-xs text-[var(--text-faint)]">
                Nothing overdue, nothing waiting.
              </p>
            </div>
          )}
          {alerts.map((alert) => {
            const Icon = ICONS[alert.severity] ?? Bell;
            return (
              <Link
                key={alert.id}
                href={alert.link}
                onClick={onClose}
                className="flex gap-2.5 border-b border-[var(--border)] px-3 py-2.5 last:border-0 hover:bg-[var(--surface-2)]"
              >
                <Icon
                  size={15}
                  className="mt-0.5 shrink-0"
                  style={{ color: COLORS[alert.severity] }}
                />
                <div className="min-w-0">
                  <p className="truncate text-[0.82rem] font-medium text-[var(--text)]">
                    {alert.title}
                  </p>
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {alert.body}
                  </p>
                  {alert.date && (
                    <p className="mt-0.5 text-[0.68rem] text-[var(--text-faint)]">
                      {fmtDate(alert.date)}
                    </p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
        <Link
          href="/notifications"
          onClick={onClose}
          className="block border-t border-[var(--border)] px-3 py-2 text-center text-xs font-semibold text-[var(--accent-text)] hover:bg-[var(--surface-2)]"
        >
          View all notifications
        </Link>
      </div>
    </>
  );
}

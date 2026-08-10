"use client";

import { useState, type ReactNode } from "react";

export type Tab = {
  id: string;
  label: string;
  count?: number;
  content: ReactNode;
};

/** Horizontal, scrollable on mobile — used by every detail page. */
export function Tabs({
  tabs,
  initial,
  right,
}: {
  tabs: Tab[];
  initial?: string;
  right?: ReactNode;
}) {
  const [active, setActive] = useState(initial ?? tabs[0]?.id);
  const current = tabs.find((t) => t.id === active) ?? tabs[0];

  return (
    <div>
      <div className="mb-4 flex items-center gap-3 border-b border-[var(--border)]">
        <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                tab.id === current?.id
                  ? "border-[var(--accent)] text-[var(--text)]"
                  : "border-transparent text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className="ml-1.5 rounded-full bg-[var(--surface-3)] px-1.5 py-0.5 text-[0.65rem] text-[var(--text-muted)]">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
        {right && <div className="shrink-0 pb-1.5">{right}</div>}
      </div>
      <div>{current?.content}</div>
    </div>
  );
}

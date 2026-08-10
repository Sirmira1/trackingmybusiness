"use client";

import { useState } from "react";
import {
  Briefcase,
  CheckSquare,
  CreditCard,
  FileText,
  MessageSquare,
  Plus,
  Receipt,
  Target,
  Timer,
  Users,
  Wallet,
} from "lucide-react";
import { useApp } from "./context";
import type { EntityName } from "@/lib/entities";
import { TimerStartModal } from "./timer-widget";

const ACTIONS: {
  entity: EntityName | "timer";
  label: string;
  icon: typeof Users;
  tone: string;
}[] = [
  { entity: "timer", label: "Start timer", icon: Timer, tone: "var(--green)" },
  { entity: "timeEntry", label: "Log time", icon: Timer, tone: "var(--cyan)" },
  { entity: "client", label: "New client", icon: Users, tone: "var(--violet)" },
  { entity: "lead", label: "New lead", icon: Target, tone: "var(--cyan)" },
  { entity: "project", label: "New project", icon: Briefcase, tone: "var(--accent)" },
  { entity: "task", label: "New task", icon: CheckSquare, tone: "var(--blue)" },
  { entity: "quote", label: "New quote", icon: FileText, tone: "var(--violet)" },
  { entity: "invoice", label: "New invoice", icon: Receipt, tone: "var(--accent)" },
  { entity: "payment", label: "Record payment", icon: CreditCard, tone: "var(--green)" },
  { entity: "expense", label: "Add expense", icon: Wallet, tone: "var(--amber)" },
  {
    entity: "communication",
    label: "Add follow-up",
    icon: MessageSquare,
    tone: "var(--pink)",
  },
];

/** Dashboard grid of one-click entry points. */
export function QuickActions({ compact = false }: { compact?: boolean }) {
  const app = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);

  function run(entity: EntityName | "timer") {
    setMenuOpen(false);
    if (entity === "timer") setTimerOpen(true);
    else app.openEntity(entity);
  }

  if (compact) {
    return (
      <>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="btn btn-primary h-9"
            aria-label="Quick actions"
          >
            <Plus size={16} />
            <span className="hidden md:inline">New</span>
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              <div className="anim-pop absolute right-0 z-50 mt-1.5 w-56 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] py-1 shadow-[var(--shadow-lg)]">
                {ACTIONS.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.label}
                      onClick={() => run(action.entity)}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                    >
                      <Icon size={15} style={{ color: action.tone }} />
                      {action.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
        <TimerStartModal open={timerOpen} onClose={() => setTimerOpen(false)} />
      </>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              onClick={() => run(action.entity)}
              className="card card-hover flex items-center gap-2.5 px-3 py-2.5 text-left"
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                style={{ background: `color-mix(in srgb, ${action.tone} 14%, transparent)` }}
              >
                <Icon size={15} style={{ color: action.tone }} />
              </span>
              <span className="truncate text-[0.8rem] font-medium text-[var(--text)]">
                {action.label}
              </span>
            </button>
          );
        })}
      </div>
      <TimerStartModal open={timerOpen} onClose={() => setTimerOpen(false)} />
    </>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Briefcase,
  CalendarDays,
  CheckSquare,
  Clock,
  CreditCard,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Moon,
  Receipt,
  Repeat,
  Search,
  Settings as SettingsIcon,
  Sun,
  Tags,
  Target,
  Users,
  Wallet,
  X,
  Zap,
  BookOpen,
} from "lucide-react";
import { useApp, useTheme } from "./context";
import { QuickActions } from "./quick-actions";
import { TimerBar } from "./timer-widget";
import { AlertsMenu } from "./alerts-menu";
import type { Alert } from "@/lib/queries";

type NavItem = { href: string; label: string; icon: typeof Users; badge?: number };

export const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Overview",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    title: "Pipeline",
    items: [
      { href: "/clients", label: "Clients", icon: Users },
      { href: "/leads", label: "Leads", icon: Target },
      { href: "/quotes", label: "Quotes", icon: FileText },
    ],
  },
  {
    title: "Delivery",
    items: [
      { href: "/projects", label: "Projects", icon: Briefcase },
      { href: "/tasks", label: "Tasks", icon: CheckSquare },
      { href: "/time", label: "Time", icon: Clock },
      { href: "/calendar", label: "Calendar", icon: CalendarDays },
    ],
  },
  {
    title: "Money",
    items: [
      { href: "/invoices", label: "Invoices", icon: Receipt },
      { href: "/payments", label: "Payments", icon: CreditCard },
      { href: "/expenses", label: "Expenses", icon: Wallet },
      { href: "/recurring", label: "Recurring", icon: Repeat },
      { href: "/services", label: "Services", icon: Tags },
    ],
  },
  {
    title: "Records",
    items: [
      { href: "/communications", label: "Communications", icon: MessageSquare },
      { href: "/documents", label: "Documents", icon: FolderOpen },
      { href: "/settings", label: "Settings", icon: SettingsIcon },
      { href: "/guide", label: "Guide", icon: BookOpen },
    ],
  },
];

const MOBILE_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: Briefcase },
  { href: "/time", label: "Time", icon: Clock },
  { href: "/invoices", label: "Invoices", icon: Receipt },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  children,
  alerts,
  timer,
  businessName,
}: {
  children: React.ReactNode;
  alerts: Alert[];
  timer: {
    id: string;
    seconds: number;
    description: string | null;
    projectName: string | null;
  } | null;
  businessName: string;
}) {
  const pathname = usePathname();
  const app = useApp();
  const { theme, toggle } = useTheme();
  const [mobileNav, setMobileNav] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  const unread = alerts.filter((a) => a.severity !== "info").length;

  return (
    <div className="min-h-screen">
      {/* ---------------- Desktop sidebar ---------------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[228px] flex-col border-r border-[var(--border)] bg-[var(--bg-elevated)] lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-4 py-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
            <Zap size={17} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-[var(--text)]">
              {businessName || "DevBiz"}
            </span>
            <span className="block text-[0.65rem] text-[var(--text-faint)]">
              Business OS
            </span>
          </span>
        </Link>

        <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="mb-3">
              <div className="px-2.5 pb-1 pt-2 text-[0.62rem] font-semibold uppercase tracking-[0.09em] text-[var(--text-faint)]">
                {group.title}
              </div>
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[0.82rem] font-medium ${
                      active
                        ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                        : "text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                    }`}
                  >
                    <Icon size={16} strokeWidth={active ? 2.3 : 1.9} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-[var(--border)] p-2">
          <button
            onClick={toggle}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.82rem] font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </button>
        </div>
      </aside>

      {/* ---------------- Mobile drawer ---------------- */}
      {mobileNav && (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <div
            className="anim-fade absolute inset-0 bg-black/60"
            onClick={() => setMobileNav(false)}
          />
          <div className="anim-slide absolute inset-y-0 right-0 flex w-[280px] flex-col border-l border-[var(--border)] bg-[var(--bg-elevated)]">
            <div className="flex items-center justify-between px-4 py-4">
              <span className="text-sm font-semibold">Menu</span>
              <button onClick={() => setMobileNav(false)} aria-label="Close menu">
                <X size={18} className="text-[var(--text-muted)]" />
              </button>
            </div>
            <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-6">
              {NAV_GROUPS.map((group) => (
                <div key={group.title} className="mb-3">
                  <div className="px-2.5 pb-1 pt-2 text-[0.62rem] font-semibold uppercase tracking-[0.09em] text-[var(--text-faint)]">
                    {group.title}
                  </div>
                  {group.items.map((item) => {
                    const active = isActive(pathname, item.href);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileNav(false)}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium ${
                          active
                            ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        <Icon size={16} />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              ))}
              <button
                onClick={toggle}
                className="mt-2 flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[var(--text-muted)]"
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </button>
            </nav>
          </div>
        </div>
      )}

      {/* ---------------- Main column ---------------- */}
      <div className="lg:pl-[228px]">
        <header className="app-header sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur">
          <div className="flex h-14 items-center gap-2 px-3 sm:px-5">
            <button
              onClick={app.openSearch}
              className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-left text-sm text-[var(--text-faint)] hover:border-[var(--border-strong)] sm:max-w-sm"
            >
              <Search size={15} />
              <span className="truncate">Search…</span>
              <kbd className="ml-auto hidden rounded border border-[var(--border)] px-1.5 py-0.5 text-[0.65rem] sm:block">
                ⌘K
              </kbd>
            </button>

            <div className="ml-auto flex items-center gap-1.5">
              <TimerBar timer={timer} />

              <div className="relative">
                <button
                  onClick={() => setAlertsOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  <Bell size={16} />
                  {unread > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--red)] px-1 text-[0.6rem] font-bold text-white">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </button>
                {alertsOpen && (
                  <AlertsMenu alerts={alerts} onClose={() => setAlertsOpen(false)} />
                )}
              </div>

              <div className="hidden sm:block">
                <QuickActions compact />
              </div>

              <button
                onClick={() => setMobileNav(true)}
                aria-label="Open menu"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] lg:hidden"
              >
                <Menu size={16} />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-3 pb-24 pt-4 sm:px-5 sm:pb-10 sm:pt-5">
          {children}
        </main>
      </div>

      {/* ---------------- Mobile bottom nav ---------------- */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--bg-elevated)]/95 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {MOBILE_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 py-2 text-[0.62rem] font-medium ${
                  active ? "text-[var(--accent-text)]" : "text-[var(--text-faint)]"
                }`}
              >
                <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
                {item.label}
              </Link>
            );
          })}
          <button
            onClick={() => setMobileNav(true)}
            className="flex flex-col items-center gap-0.5 py-2 text-[0.62rem] font-medium text-[var(--text-faint)]"
          >
            <Menu size={18} />
            More
          </button>
        </div>
      </nav>
    </div>
  );
}

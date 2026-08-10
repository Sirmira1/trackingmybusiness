import Link from "next/link";
import type { ReactNode } from "react";
import type { Tone } from "@/lib/constants";

const TONE_VARS: Record<Tone, { fg: string; bg: string }> = {
  gray: { fg: "var(--text-muted)", bg: "var(--gray-soft)" },
  blue: { fg: "var(--blue)", bg: "var(--blue-soft)" },
  green: { fg: "var(--green)", bg: "var(--green-soft)" },
  amber: { fg: "var(--amber)", bg: "var(--amber-soft)" },
  red: { fg: "var(--red)", bg: "var(--red-soft)" },
  violet: { fg: "var(--violet)", bg: "var(--violet-soft)" },
  cyan: { fg: "var(--cyan)", bg: "var(--cyan-soft)" },
  pink: { fg: "var(--pink)", bg: "var(--pink-soft)" },
};

export function toneColor(tone: Tone = "gray") {
  return TONE_VARS[tone] ?? TONE_VARS.gray;
}

export function Badge({
  children,
  tone = "gray",
  dot = false,
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}) {
  const { fg, bg } = toneColor(tone);
  return (
    <span className={`badge ${className}`} style={{ color: fg, background: bg }}>
      {dot && (
        <span
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{ background: fg }}
        />
      )}
      {children}
    </span>
  );
}

export function StatusBadge({
  status,
  map,
}: {
  status: string;
  map: Record<string, Tone>;
}) {
  return (
    <Badge tone={map[status] ?? "gray"} dot>
      {status}
    </Badge>
  );
}

export function Card({
  children,
  className = "",
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div className={`card ${padded ? "p-4" : ""} ${className}`}>{children}</div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
  href,
  linkLabel,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-[0.95rem] font-semibold text-[var(--text)]">{title}</h2>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[var(--text-faint)]">{subtitle}</p>
        )}
      </div>
      <div className="flex items-center gap-2">
        {action}
        {href && (
          <Link
            href={href}
            className="text-xs font-semibold text-[var(--accent-text)] hover:underline"
          >
            {linkLabel ?? "View all"}
          </Link>
        )}
      </div>
    </div>
  );
}

export function StatTile({
  label,
  value,
  sub,
  tone,
  icon,
  href,
}: {
  label: string;
  value: string;
  sub?: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
  href?: string;
}) {
  const color = tone ? toneColor(tone).fg : "var(--text)";
  const body = (
    <div className="card card-hover h-full p-3.5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[0.7rem] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
          {label}
        </span>
        {icon && <span className="text-[var(--text-faint)]">{icon}</span>}
      </div>
      <div className="tnum mt-1.5 text-xl font-semibold" style={{ color }}>
        {value}
      </div>
      {sub && <div className="mt-1 text-xs text-[var(--text-muted)]">{sub}</div>}
    </div>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

export function Progress({
  value,
  tone = "accent",
  showLabel = false,
  height = 6,
}: {
  value: number;
  tone?: Tone | "accent";
  showLabel?: boolean;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const color = tone === "accent" ? "var(--accent)" : toneColor(tone).fg;
  return (
    <div className="flex items-center gap-2">
      <div className="meter flex-1" style={{ height }}>
        <span style={{ width: `${pct}%`, background: color }} />
      </div>
      {showLabel && (
        <span className="tnum w-9 text-right text-xs text-[var(--text-muted)]">
          {pct}%
        </span>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  hint,
  action,
  icon,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {icon && <div className="text-[var(--text-faint)]">{icon}</div>}
      <p className="text-sm font-medium text-[var(--text)]">{title}</p>
      {hint && <p className="max-w-sm text-xs text-[var(--text-muted)]">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-5">
      {back && (
        <Link
          href={back.href}
          className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
            {title}
          </h1>
          {subtitle && (
            <div className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</div>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

/** Label / value row used across detail panels. */
export function Field({
  label,
  children,
  mono = false,
}: {
  label: string;
  children: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="shrink-0 text-xs text-[var(--text-faint)]">{label}</span>
      <span
        className={`min-w-0 truncate text-right text-sm text-[var(--text)] ${mono ? "mono" : ""}`}
      >
        {children}
      </span>
    </div>
  );
}

export function MoneyDelta({ value, format }: { value: number; format: (n: number) => string }) {
  const tone = value > 0 ? "green" : value < 0 ? "red" : "gray";
  return (
    <span className="tnum" style={{ color: toneColor(tone as Tone).fg }}>
      {value > 0 ? "+" : ""}
      {format(value)}
    </span>
  );
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  // Deterministic hue so each client keeps the same colour everywhere.
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-lg font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `hsl(${hue} 55% 50% / 0.16)`,
        color: `hsl(${hue} 70% 65%)`,
      }}
    >
      {letters || "?"}
    </span>
  );
}

export function Divider({ className = "" }: { className?: string }) {
  return <div className={`h-px w-full bg-[var(--border)] ${className}`} />;
}

export function KeyValueGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-x-6 sm:grid-cols-2">{children}</div>;
}

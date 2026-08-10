import {
  format,
  formatDistanceToNowStrict,
  differenceInCalendarDays,
  isValid,
} from "date-fns";

let currencyCode = "CAD";
let localeCode = "en-CA";

/** Called once per request from the layout so formatting follows settings. */
export function configureFormatting(currency?: string, locale?: string) {
  if (currency) currencyCode = currency;
  if (locale) localeCode = locale;
}

export function money(value: number | null | undefined, opts?: { cents?: boolean }) {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat(localeCode, {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: opts?.cents === false ? 0 : 2,
    maximumFractionDigits: opts?.cents === false ? 0 : 2,
  }).format(Number.isFinite(n) ? n : 0);
}

/** Compact money for chart axes: $12.5k */
export function moneyShort(value: number | null | undefined) {
  const n = Number(value ?? 0);
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function percent(value: number | null | undefined, digits = 0) {
  const n = Number(value ?? 0);
  return `${Number.isFinite(n) ? n.toFixed(digits) : "0"}%`;
}

/** 152 minutes -> "2h 32m" */
export function duration(minutes: number | null | undefined) {
  const total = Math.max(0, Math.round(Number(minutes ?? 0)));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** Decimal hours, the unit used for estimates and billing. */
export function hours(value: number | null | undefined, digits = 1) {
  const n = Number(value ?? 0);
  return `${(Number.isFinite(n) ? n : 0).toFixed(digits)}h`;
}

export function minutesToHours(minutes: number | null | undefined) {
  return Math.round(((Number(minutes ?? 0) / 60) + Number.EPSILON) * 100) / 100;
}

/** Timer display: seconds -> 01:23:45 */
export function clock(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, "0")).join(":");
}

type DateLike = Date | string | null | undefined;

function toDate(value: DateLike): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return isValid(d) ? d : null;
}

export function fmtDate(value: DateLike, pattern = "MMM d, yyyy") {
  const d = toDate(value);
  return d ? format(d, pattern) : "—";
}

export function fmtDateTime(value: DateLike) {
  return fmtDate(value, "MMM d, yyyy · h:mm a");
}

export function fmtTime(value: DateLike) {
  return fmtDate(value, "h:mm a");
}

/** ISO yyyy-MM-dd, the value format every <input type="date"> expects. */
export function inputDate(value: DateLike) {
  const d = toDate(value);
  return d ? format(d, "yyyy-MM-dd") : "";
}

export function inputDateTime(value: DateLike) {
  const d = toDate(value);
  return d ? format(d, "yyyy-MM-dd'T'HH:mm") : "";
}

export function relative(value: DateLike) {
  const d = toDate(value);
  if (!d) return "—";
  return `${formatDistanceToNowStrict(d)} ${d.getTime() > Date.now() ? "from now" : "ago"}`;
}

/** Positive = in the future, negative = overdue. */
export function daysUntil(value: DateLike) {
  const d = toDate(value);
  if (!d) return null;
  return differenceInCalendarDays(d, new Date());
}

/** "in 3 days" / "2 days overdue" / "today" */
export function dueLabel(value: DateLike) {
  const days = daysUntil(value);
  if (days === null) return "No date";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days > 0) return `in ${days} days`;
  return `${Math.abs(days)} days overdue`;
}

export function initials(name: string | null | undefined) {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function splitTags(tags: string | null | undefined): string[] {
  return (tags ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

export function fileSize(bytes: number) {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let n = bytes;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i += 1;
  }
  return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
}

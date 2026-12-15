/**
 * Display formatting. The backend stores and returns instants in UTC (RFC 3339); every instant is
 * shown in the **tenant** time zone (tenant settings), never the browser's zone.
 */
import type { Locale } from "./locale";
import { parseCivil } from "./dates";

const INTL_LOCALE: Record<Locale, string> = { en: "en-GB", id: "id-ID" };

export function intlLocale(locale: Locale): string {
  return INTL_LOCALE[locale];
}

const cache = new Map<string, Intl.DateTimeFormat>();
function dtf(locale: Locale, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(opts)}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(INTL_LOCALE[locale], opts);
    cache.set(key, f);
  }
  return f;
}

function toDate(value: string | Date): Date | null {
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "30 Nov 2026, 14:05" in `timeZone`. Returns "—" for null/invalid. */
export function formatDateTime(
  value: string | Date | null | undefined,
  timeZone: string,
  locale: Locale = "en",
): string {
  if (!value) return "—";
  const d = toDate(value);
  if (!d) return "—";
  return dtf(locale, {
    timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(d);
}

/** "14:05" in `timeZone`. */
export function formatTime(
  value: string | Date | null | undefined,
  timeZone: string,
  locale: Locale = "en",
): string {
  if (!value) return "—";
  const d = toDate(value);
  if (!d) return "—";
  return dtf(locale, { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
}

/** The tenant-local calendar date ("YYYY-MM-DD") of an instant. */
export function civilDateInZone(value: string | Date, timeZone: string): string {
  const d = toDate(value);
  if (!d) throw new RangeError("invalid instant");
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Today in the tenant time zone ("YYYY-MM-DD"). */
export function todayInZone(timeZone: string, now: Date = new Date()): string {
  return civilDateInZone(now, timeZone);
}

/** A civil date "YYYY-MM-DD" as "Mon, 30 Nov 2026" (no zone conversion). */
export function formatCivilDate(
  value: string | null | undefined,
  locale: Locale = "en",
  style: "long" | "short" | "weekday" | "dayMonth" = "short",
): string {
  if (!value) return "—";
  let d: Date;
  try {
    d = parseCivil(value);
  } catch {
    return value;
  }
  const opts: Intl.DateTimeFormatOptions =
    style === "long"
      ? { timeZone: "UTC", weekday: "short", day: "2-digit", month: "short", year: "numeric" }
      : style === "weekday"
        ? { timeZone: "UTC", weekday: "short" }
        : style === "dayMonth"
          ? { timeZone: "UTC", day: "2-digit", month: "short" }
          : { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric" };
  return dtf(locale, opts).format(d);
}

/** "November 2026" for a "YYYY-MM" or civil date. */
export function formatMonth(value: string, locale: Locale = "en"): string {
  const d = parseCivil(`${value.slice(0, 7)}-01`);
  return dtf(locale, { timeZone: "UTC", month: "long", year: "numeric" }).format(d);
}

/** 450 → "7h 30m"; 0 → "0m". */
export function formatMinutes(total: number): string {
  const sign = total < 0 ? "-" : "";
  const abs = Math.abs(Math.round(total));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h === 0) return `${sign}${m}m`;
  return m === 0 ? `${sign}${h}h` : `${sign}${h}h ${m}m`;
}

/** 120 → "120 m"; 1530 → "1.5 km". */
export function formatDistance(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || Number.isNaN(meters)) return "—";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatNumber(value: number, locale: Locale = "en"): string {
  return new Intl.NumberFormat(INTL_LOCALE[locale]).format(value);
}

/** Whole rupiah ("Rp 1.500.000" / "Rp1,500,000"): IDR never shows decimals. Null/invalid -> "—". */
export function formatMoney(value: number | null | undefined, locale: Locale = "en"): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(value);
}

/** Short zone label, e.g. "GMT+7", for showing next to times. */
export function zoneLabel(timeZone: string, at: Date = new Date()): string {
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName");
  return part?.value ?? timeZone;
}

const RELATIVE_UNITS: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** "5 minutes ago" / "2 days ago"; "now" under a minute; "—" for null/invalid. */
export function formatRelativeTime(
  value: string | Date | null | undefined,
  locale: Locale = "en",
  now: Date = new Date(),
): string {
  if (!value) return "—";
  const d = toDate(value);
  if (!d) return "—";
  const rtf = new Intl.RelativeTimeFormat(INTL_LOCALE[locale], { numeric: "auto" });
  const seconds = Math.round((d.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(seconds);
  for (const [unit, size] of RELATIVE_UNITS) {
    if (abs >= size) return rtf.format(Math.trunc(seconds / size), unit);
  }
  return rtf.format(0, "second");
}

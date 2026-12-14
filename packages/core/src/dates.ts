/**
 * Civil (calendar) date helpers. Backend dates (`workDate`, `joinDate`, holiday `date`, roster
 * `date`) are tenant-local "YYYY-MM-DD" values without a time zone; they are handled here as UTC
 * midnights so arithmetic never shifts a day because of the browser's own zone.
 */

const CIVIL_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Returns true for a well-formed, real calendar date "YYYY-MM-DD". */
export function isCivilDate(value: string): boolean {
  const m = CIVIL_RE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

/** Parses "YYYY-MM-DD" to a UTC-midnight Date. Throws on malformed input. */
export function parseCivil(value: string): Date {
  if (!isCivilDate(value)) throw new RangeError(`invalid civil date: ${value}`);
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
}

/** Formats a UTC-midnight Date as "YYYY-MM-DD". */
export function toCivil(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(value: string, days: number): string {
  const d = parseCivil(value);
  d.setUTCDate(d.getUTCDate() + days);
  return toCivil(d);
}

/** Whole days from `from` to `to` (to - from). */
export function diffDays(from: string, to: string): number {
  return Math.round((parseCivil(to).getTime() - parseCivil(from).getTime()) / 86_400_000);
}

/** ISO weekday: 1 = Monday ... 7 = Sunday (same numbering as the backend `workingDays`/`weekdays`). */
export function isoWeekday(value: string): number {
  const day = parseCivil(value).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Monday of the ISO week containing `value`. */
export function startOfIsoWeek(value: string): string {
  return addDays(value, 1 - isoWeekday(value));
}

export function endOfIsoWeek(value: string): string {
  return addDays(startOfIsoWeek(value), 6);
}

export function startOfMonth(value: string): string {
  return `${value.slice(0, 7)}-01`;
}

export function endOfMonth(value: string): string {
  const d = parseCivil(startOfMonth(value));
  d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(0);
  return toCivil(d);
}

/** Adds whole months, clamping to the first of the month (used for month navigation). */
export function addMonths(value: string, months: number): string {
  const d = parseCivil(startOfMonth(value));
  d.setUTCMonth(d.getUTCMonth() + months);
  return toCivil(d);
}

/** Every date from `from` to `to`, inclusive. Empty when `to` < `from`. */
export function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  const n = diffDays(from, to);
  for (let i = 0; i <= n; i++) out.push(addDays(from, i));
  return out;
}

/** "YYYY-MM" of a civil date. */
export function monthKey(value: string): string {
  return value.slice(0, 7);
}

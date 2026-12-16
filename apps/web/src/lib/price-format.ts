import type { Locale } from "@hr/core/locale";

/** Full rupiah in Indonesian notation for both locales: "Rp 3.600.000". */
export function formatRupiah(value: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(value)}`;
}

/**
 * Compact rupiah for marketing copy. ID: "Rp 20rb", "Rp 1,2jt". EN: "Rp 20K", "Rp 1.2M".
 * Falls back to the full amount when it does not divide cleanly.
 */
export function formatRupiahShort(value: number, locale: Locale): string {
  const intl = locale === "id" ? "id-ID" : "en-US";
  if (value >= 1_000_000 && value % 100_000 === 0) {
    const m = new Intl.NumberFormat(intl, { maximumFractionDigits: 1 }).format(value / 1_000_000);
    return `Rp ${m}${locale === "id" ? "jt" : "M"}`;
  }
  if (value >= 1_000 && value % 1_000 === 0) {
    return `Rp ${value / 1_000}${locale === "id" ? "rb" : "K"}`;
  }
  return formatRupiah(value);
}

/** Replaces `{name}` placeholders in a copy template. Unknown keys are left as-is. */
export function fillTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}

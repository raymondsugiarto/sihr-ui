import { formatMoney } from "@hr/core/format";

/** Full rupiah, Indonesian style: "Rp 350.000". */
export function formatRupiah(value: number): string {
  // id-ID puts a no-break space after "Rp"; normalise to a plain space for consistent wrapping.
  return formatMoney(value, "id").replace(/\u00a0/g, " ");
}

/**
 * Compact rupiah used in marketing copy: 20_000 -> "Rp 20rb", 1_200_000 -> "Rp 1,2jt".
 * Falls back to the full amount when it does not divide cleanly.
 */
export function formatRupiahShort(value: number): string {
  if (value >= 1_000_000 && value % 100_000 === 0) {
    const jt = value / 1_000_000;
    return `Rp ${jt.toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt`;
  }
  if (value >= 1_000 && value % 1_000 === 0) return `Rp ${value / 1_000}rb`;
  return formatRupiah(value);
}

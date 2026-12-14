import { formatDateTime } from "@hr/core/format";
import type { Locale } from "@hr/core/locale";

/** Platform staff see instants in their own browser zone (there is no tenant zone here). */
export function browserZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function formatInstant(value: string | null | undefined, locale: Locale): string {
  return formatDateTime(value, browserZone(), locale);
}

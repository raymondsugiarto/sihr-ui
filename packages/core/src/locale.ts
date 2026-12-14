export type Locale = "en" | "id";

export const LOCALES: readonly Locale[] = ["en", "id"] as const;

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "id";
}

import type { Locale } from "../locale";
import { en, type MessageKey } from "./en";
import { id } from "./id";

export type { MessageKey };
export type TranslateVars = Record<string, string | number>;
export type Translate = (key: MessageKey, vars?: TranslateVars) => string;

const DICTIONARIES: Record<Locale, Partial<Record<MessageKey, string>>> = { en, id };

/** Replaces `{name}` placeholders with `vars.name`. Unknown placeholders are left as-is. */
export function interpolate(template: string, vars?: TranslateVars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

/** Builds `t()` for a locale. Missing translations fall back to English, then to the key. */
export function createTranslator(locale: Locale): Translate {
  const dict = DICTIONARIES[locale];
  return (key, vars) => interpolate(dict[key] ?? en[key] ?? key, vars);
}

/** Keys present in English but not yet translated for `locale` (used by tests / tooling). */
export function missingKeys(locale: Locale): MessageKey[] {
  const dict = DICTIONARIES[locale];
  return (Object.keys(en) as MessageKey[]).filter((k) => dict[k] === undefined);
}

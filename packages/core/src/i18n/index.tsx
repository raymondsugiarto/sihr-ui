"use client";

import * as React from "react";
import { isLocale, type Locale } from "../locale";
import { createTranslator, type Translate } from "./translate";

export { createTranslator, interpolate, missingKeys } from "./translate";
export type { MessageKey, Translate, TranslateVars } from "./translate";

const STORAGE_KEY = "hr.locale";

interface I18nContextValue {
  locale: Locale;
  /** Explicit user choice; persisted per browser. */
  setLocale: (locale: Locale) => void;
  /** Applies the tenant default unless the user picked a language on this browser. */
  applyDefaultLocale: (locale: Locale) => void;
  t: Translate;
}

const I18nContext = React.createContext<I18nContextValue | null>(null);

function readStoredLocale(): Locale | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return isLocale(v) ? v : null;
  } catch {
    return null;
  }
}

interface I18nProviderProps {
  children: React.ReactNode;
  /** Initial locale before the stored/tenant preference is known. */
  defaultLocale?: Locale;
}

export function I18nProvider({ children, defaultLocale = "en" }: I18nProviderProps) {
  const [locale, setLocaleState] = React.useState<Locale>(defaultLocale);

  React.useEffect(() => {
    const stored = readStoredLocale();
    if (stored) setLocaleState(stored);
  }, []);

  React.useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = React.useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage unavailable: keep the in-memory choice
    }
  }, []);

  const applyDefaultLocale = React.useCallback((next: Locale) => {
    if (!readStoredLocale()) setLocaleState(next);
  }, []);

  const value = React.useMemo<I18nContextValue>(
    () => ({ locale, setLocale, applyDefaultLocale, t: createTranslator(locale) }),
    [locale, setLocale, applyDefaultLocale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = React.useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}

/** Shorthand for `useI18n().t`. */
export function useT(): Translate {
  return useI18n().t;
}

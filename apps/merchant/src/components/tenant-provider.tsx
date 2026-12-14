"use client";

import * as React from "react";
import type { SettingOutput, TenantOutput } from "@hr/api/merchant";
import { useI18n } from "@hr/core/i18n";
import {
  formatCivilDate,
  formatDateTime,
  formatTime,
  todayInZone,
  zoneLabel,
} from "@hr/core/format";
import { api } from "@/lib/api";

/** Fallback until /settings answers (the backend default tenant zone). */
export const DEFAULT_TIMEZONE = "Asia/Jakarta";

interface TenantContextValue {
  settings: SettingOutput | null;
  company: TenantOutput | null;
  /** IANA zone used to display every instant (backend stores UTC). */
  timezone: string;
  reload: () => Promise<void>;
  setSettings: (s: SettingOutput) => void;
  setCompany: (c: TenantOutput) => void;
}

const TenantContext = React.createContext<TenantContextValue | null>(null);

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const { applyDefaultLocale } = useI18n();
  const [settings, setSettings] = React.useState<SettingOutput | null>(null);
  const [company, setCompany] = React.useState<TenantOutput | null>(null);

  const reload = React.useCallback(async () => {
    const [s, c] = await Promise.allSettled([api.tenant.getSettings(), api.tenant.getCompany()]);
    if (s.status === "fulfilled") {
      setSettings(s.value);
      applyDefaultLocale(s.value.locale);
    }
    if (c.status === "fulfilled") setCompany(c.value);
  }, [applyDefaultLocale]);

  React.useEffect(() => {
    void reload();
  }, [reload]);

  const value = React.useMemo<TenantContextValue>(
    () => ({
      settings,
      company,
      timezone: settings?.timezone ?? DEFAULT_TIMEZONE,
      reload,
      setSettings,
      setCompany,
    }),
    [settings, company, reload],
  );
  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
}

export function useTenant(): TenantContextValue {
  const ctx = React.useContext(TenantContext);
  if (!ctx) throw new Error("useTenant must be used inside <TenantProvider>");
  return ctx;
}

/** Formatters bound to the tenant time zone and the UI locale. */
export function useFormat() {
  const { timezone } = useTenant();
  const { locale } = useI18n();
  return React.useMemo(
    () => ({
      timezone,
      zone: zoneLabel(timezone),
      dateTime: (v: string | null | undefined) => formatDateTime(v, timezone, locale),
      time: (v: string | null | undefined) => formatTime(v, timezone, locale),
      date: (v: string | null | undefined, style?: Parameters<typeof formatCivilDate>[2]) =>
        formatCivilDate(v, locale, style),
      today: () => todayInZone(timezone),
    }),
    [timezone, locale],
  );
}

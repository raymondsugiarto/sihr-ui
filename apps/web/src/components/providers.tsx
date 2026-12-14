"use client";

import * as React from "react";
import { I18nProvider, useI18n } from "@hr/core/i18n";
import { isLocale } from "@hr/core/locale";
import { Toaster } from "@hr/ui/components/sonner";
import { ThemeProvider } from "@hr/ui/components/theme-provider";

function LocaleQuerySync() {
  const { applyDefaultLocale, setLocale } = useI18n();

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryLang = params.get("lang");
    if (isLocale(queryLang)) {
      setLocale(queryLang);
      return;
    }

    const browserLang = navigator.language.toLowerCase();
    if (browserLang.startsWith("id")) {
      applyDefaultLocale("id");
    }
  }, [applyDefaultLocale, setLocale]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <LocaleQuerySync />
        {children}
        <Toaster richColors closeButton position="top-right" />
      </I18nProvider>
    </ThemeProvider>
  );
}

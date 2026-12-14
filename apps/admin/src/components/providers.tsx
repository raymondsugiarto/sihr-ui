"use client";

import * as React from "react";
import { I18nProvider } from "@hr/core/i18n";
import { Toaster } from "@hr/ui/components/sonner";
import { ThemeProvider } from "@hr/ui/components/theme-provider";
import { TooltipProvider } from "@hr/ui/components/tooltip";
import { AuthProvider } from "@/components/auth-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <I18nProvider>
        <TooltipProvider>
          <AuthProvider>{children}</AuthProvider>
          <Toaster richColors closeButton position="top-right" />
        </TooltipProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

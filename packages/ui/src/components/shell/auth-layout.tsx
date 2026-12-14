"use client";

import * as React from "react";
import { useI18n } from "@hr/core/i18n";
import { isLocale } from "@hr/core/locale";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@hr/ui/components/card";
import { NativeSelect, NativeSelectOption } from "@hr/ui/components/native-select";

interface AuthLayoutProps {
  brand: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** Centered card used by sign-in, sign-up, invite and password pages. */
export function AuthLayout({ brand, title, description, footer, children }: AuthLayoutProps) {
  const { t, locale, setLocale } = useI18n();
  return (
    <div className="bg-muted/40 flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10">
      <p className="text-h3 font-semibold">{brand}</p>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-h3">{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </CardHeader>
        <CardContent>{children}</CardContent>
        {footer ? (
          <CardFooter className="text-small flex-col items-start gap-2">{footer}</CardFooter>
        ) : null}
      </Card>
      <label className="text-small text-text-muted flex items-center gap-2">
        {t("common.language")}
        <NativeSelect
          size="sm"
          value={locale}
          onChange={(e) => isLocale(e.target.value) && setLocale(e.target.value)}
          aria-label={t("common.language")}
        >
          <NativeSelectOption value="en">English</NativeSelectOption>
          <NativeSelectOption value="id">Bahasa Indonesia</NativeSelectOption>
        </NativeSelect>
      </label>
    </div>
  );
}

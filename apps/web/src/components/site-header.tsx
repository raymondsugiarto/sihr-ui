"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { MenuIcon, MoonIcon, SunIcon, XIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useI18n } from "@hr/core/i18n";
import { LOCALES, type Locale } from "@hr/core/locale";
import { Button } from "@hr/ui/components/button";
import { cn } from "@hr/ui/lib/utils";
import { landingCopy } from "@/lib/landing-copy";
import { siteConfig } from "@/lib/site-config";

export function SiteHeader() {
  const { locale, setLocale } = useI18n();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const copy = landingCopy[locale];
  const isDark = mounted && resolvedTheme === "dark";

  function handleLocaleChange(next: Locale) {
    setLocale(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", next);
      window.history.replaceState({}, "", url.toString());
    }
  }

  const navItems = [
    { href: "/#portals", label: copy.nav.portals },
    { href: "/#features", label: copy.nav.features },
    { href: "/#pricing", label: copy.nav.pricing },
    { href: "/privacy-policy", label: copy.nav.privacy },
    { href: "/#faq", label: copy.nav.faq },
  ];

  return (
    <header className="bg-background/92 border-border sticky top-0 z-50 border-b backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="siHR Home"
          className="flex shrink-0 items-center gap-2 rounded-md focus-visible:ring-2 focus-visible:outline-none"
        >
          <Image
            src="/brand/sihr-logo-primary.svg"
            alt="siHR"
            width={88}
            height={37}
            className="h-8 w-auto dark:hidden"
            priority
          />
          <Image
            src="/brand/sihr-logo-white.svg"
            alt="siHR"
            width={88}
            height={37}
            className="hidden h-8 w-auto dark:block"
            priority
          />
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-muted-foreground hover:text-foreground text-sm font-medium transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Language switcher"
            className="border-border bg-muted/60 inline-flex items-center rounded-lg border p-0.5"
          >
            {LOCALES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => handleLocaleChange(code)}
                aria-pressed={locale === code}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-semibold uppercase transition-colors",
                  locale === code
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {code}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={copy.nav.switchTheme}
            onClick={() => setTheme(isDark ? "light" : "dark")}
          >
            {isDark ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" />}
          </Button>

          {siteConfig.merchantUrl ? (
            <a
              href={siteConfig.merchantUrl}
              className="text-muted-foreground hover:text-foreground hidden px-2 text-sm font-medium transition-colors lg:inline-flex"
            >
              {copy.nav.portalSignIn}
            </a>
          ) : null}

          <Link
            href="/#pilot-form"
            className="bg-primary text-primary-foreground hover:bg-primary/90 hidden h-9 items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors sm:inline-flex"
          >
            {copy.nav.cta}
          </Link>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="md:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <XIcon className="size-5" /> : <MenuIcon className="size-5" />}
          </Button>
        </div>
      </div>

      {menuOpen ? (
        <div className="border-border bg-background border-t px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="text-foreground hover:text-primary py-1 text-sm font-medium"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/#pilot-form"
              onClick={() => setMenuOpen(false)}
              className="bg-primary text-primary-foreground mt-1 inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium"
            >
              {copy.nav.cta}
            </Link>
          </nav>
        </div>
      ) : null}
    </header>
  );
}

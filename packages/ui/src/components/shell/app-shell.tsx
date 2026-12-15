"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOutIcon, MenuIcon, MonitorIcon, MoonIcon, SunIcon, UserIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useI18n } from "@hr/core/i18n";
import type { Locale } from "@hr/core/locale";
import { Button } from "@hr/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@hr/ui/components/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@hr/ui/components/sheet";
import { cn } from "@hr/ui/lib/utils";

export interface ShellNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface ShellNavGroup {
  label: string;
  items: ShellNavItem[];
}

export interface ShellMenuLink {
  label: string;
  href: string;
  icon?: LucideIcon;
}

interface AppShellProps {
  /** Product / portal name shown in the sidebar. */
  brand: React.ReactNode;
  /** Small line under the brand (company name, "SaaS Admin"). */
  brandSubtitle?: React.ReactNode;
  /** Already filtered for the current role. */
  nav: ShellNavGroup[];
  userName: string;
  userSubtitle?: string;
  menuLinks?: ShellMenuLink[];
  onSignOut: () => void;
  /** Optional banner above the content (e.g. trial notice). */
  banner?: React.ReactNode;
  /** Optional controls in the header, left of the user menu (e.g. a notification bell). */
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

/** Longest-prefix match so "/employees/123" highlights "Employees" but not "/". */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ nav, onNavigate }: { nav: ShellNavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname() ?? "/";
  const all = nav.flatMap((g) => g.items.map((i) => i.href));
  const active = all
    .filter((href) => isActivePath(pathname, href))
    .sort((a, b) => b.length - a.length)[0];
  return (
    <nav className="flex flex-col gap-5">
      {nav.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <p className="text-caption text-text-muted px-3 font-medium tracking-wide uppercase">
            {group.label}
          </p>
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === active;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "text-body text-sidebar-foreground hover:bg-sidebar-accent focus-visible:ring-ring/50 flex min-h-10 items-center gap-3 rounded-md px-3 font-medium transition-colors outline-none focus-visible:ring-3",
                  isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
                )}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function UserMenu({
  userName,
  userSubtitle,
  menuLinks,
  onSignOut,
}: Pick<AppShellProps, "userName" | "userSubtitle" | "menuLinks" | "onSignOut">) {
  const { t, locale, setLocale } = useI18n();
  const { theme, setTheme } = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" className="h-10 max-w-64 gap-2">
            <UserIcon aria-hidden />
            <span className="truncate">{userName}</span>
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="text-foreground block truncate font-medium">{userName}</span>
            {userSubtitle ? (
              <span className="text-caption text-text-muted block truncate">{userSubtitle}</span>
            ) : null}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        {menuLinks && menuLinks.length > 0 ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {menuLinks.map((l) => (
                <DropdownMenuItem key={l.href} render={<Link href={l.href} />}>
                  {l.icon ? <l.icon aria-hidden /> : null}
                  {l.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("common.language")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={locale} onValueChange={(v) => setLocale(v as Locale)}>
            <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="id">Bahasa Indonesia</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("common.theme")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={theme ?? "system"}
            onValueChange={(v) => setTheme(String(v))}
          >
            <DropdownMenuRadioItem value="light">
              <SunIcon aria-hidden /> {t("common.themeLight")}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">
              <MoonIcon aria-hidden /> {t("common.themeDark")}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system">
              <MonitorIcon aria-hidden /> {t("common.themeSystem")}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onSignOut}>
          <LogOutIcon aria-hidden /> {t("common.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({
  brand,
  brandSubtitle,
  nav,
  userName,
  userSubtitle,
  menuLinks,
  onSignOut,
  banner,
  headerActions,
  children,
}: AppShellProps) {
  const { t } = useI18n();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const brandBlock = (
    <div className="flex flex-col px-3">
      <span className="text-h3 font-semibold">{brand}</span>
      {brandSubtitle ? (
        <span className="text-small text-text-muted truncate">{brandSubtitle}</span>
      ) : null}
    </div>
  );

  return (
    <div className="bg-background flex min-h-dvh">
      <aside className="bg-sidebar sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r py-5 lg:flex">
        {brandBlock}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2">
          <NavLinks nav={nav} />
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="bg-sidebar w-72 gap-4 p-0 py-5">
          <SheetHeader className="p-0">
            <SheetTitle className="sr-only">{t("common.menu")}</SheetTitle>
            {brandBlock}
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2">
            <NavLinks nav={nav} onNavigate={() => setMobileOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background/95 sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b px-4 backdrop-blur">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={t("common.menu")}
            onClick={() => setMobileOpen(true)}
          >
            <MenuIcon aria-hidden />
          </Button>
          <div className="flex-1" />
          {headerActions}
          <UserMenu
            userName={userName}
            userSubtitle={userSubtitle}
            menuLinks={menuLinks}
            onSignOut={onSignOut}
          />
        </header>
        {banner}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-(--breakpoint-2xl) space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

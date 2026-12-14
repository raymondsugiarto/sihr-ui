"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { BanIcon, KeyRoundIcon } from "lucide-react";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import { ForbiddenState } from "@hr/ui/components/states";
import { AppShell } from "@hr/ui/components/shell/app-shell";
import { useAuth } from "@/components/auth-provider";
import { FullPageLoader } from "@/components/full-page-loader";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { TenantProvider, useFormat, useTenant } from "@/components/tenant-provider";
import { navForRole } from "@/lib/nav";
import { canAccessPath } from "@/lib/routes";

/** Full-screen notice for a suspended / expired-trial / terminated company (PRD 3.8, 3.9). */
function TenantBlockedScreen({ message }: { message: string }) {
  const t = useT();
  const { logout } = useAuth();
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div role="alert" className="flex max-w-md flex-col items-center gap-3 text-center">
        <BanIcon aria-hidden className="text-danger size-10" />
        <h1 className="text-h2 font-semibold">{t("auth.blockedTitle")}</h1>
        <p className="text-body text-text-muted">{message}</p>
        <Button variant="outline" onClick={() => void logout()}>
          {t("common.signOut")}
        </Button>
      </div>
    </div>
  );
}

function TrialBanner() {
  const t = useT();
  const { company } = useTenant();
  const fmt = useFormat();
  if (company?.status !== "trial" || !company.trialEndsAt) return null;
  return (
    <div className="bg-info/10 text-small text-info border-b px-4 py-2">
      {t("company.trialBanner", { date: fmt.dateTime(company.trialEndsAt) })}
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const pathname = usePathname() ?? "/";
  const { user, tenant, logout } = useAuth();
  const { company } = useTenant();
  if (!user || !tenant) return null;
  const nav = navForRole(user.role).map((g) => ({
    label: t(g.labelKey),
    items: g.items.map((i) => ({ href: i.href, label: t(i.labelKey), icon: i.icon })),
  }));
  return (
    <AppShell
      brand={t("app.merchantName")}
      brandSubtitle={`${company?.name ?? tenant.name} · ${tenant.code}`}
      nav={nav}
      userName={user.fullName}
      userSubtitle={`${user.email} · ${t(`role.${user.role}`)}`}
      menuLinks={[
        { href: "/account/password", label: t("nav.changePassword"), icon: KeyRoundIcon },
      ]}
      onSignOut={() => void logout()}
      banner={<TrialBanner />}
      headerActions={<NotificationBell />}
    >
      {canAccessPath(user.role, pathname) ? children : <ForbiddenState />}
    </AppShell>
  );
}

/** Auth guard + role-based route guard + shell for every signed-in page. */
export function PortalGuard({ children }: { children: React.ReactNode }) {
  const { state } = useAuth();
  const router = useRouter();
  const pathname = usePathname() ?? "/";

  React.useEffect(() => {
    if (state.status === "anonymous") {
      const next = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
    }
  }, [state.status, pathname, router]);

  if (state.status === "blocked") return <TenantBlockedScreen message={state.message} />;
  if (state.status !== "authenticated") return <FullPageLoader />;
  return (
    <TenantProvider>
      <Shell>{children}</Shell>
    </TenantProvider>
  );
}

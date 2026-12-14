"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useT } from "@hr/core/i18n";
import { ForbiddenState } from "@hr/ui/components/states";
import { AppShell } from "@hr/ui/components/shell/app-shell";
import { useAuth } from "@/components/auth-provider";
import { FullPageLoader } from "@/components/full-page-loader";
import { navForRole } from "@/lib/nav";
import { canAccessPath } from "@/lib/routes";

export function PortalGuard({ children }: { children: React.ReactNode }) {
  const t = useT();
  const { state, user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname() ?? "/";

  React.useEffect(() => {
    if (state.status === "anonymous") {
      const next = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
    }
  }, [state.status, pathname, router]);

  if (state.status !== "authenticated" || !user) return <FullPageLoader />;
  const nav = navForRole(user.role).map((g) => ({
    label: t(g.labelKey),
    items: g.items.map((i) => ({ href: i.href, label: t(i.labelKey), icon: i.icon })),
  }));
  return (
    <AppShell
      brand={t("app.adminName")}
      brandSubtitle={t(`admin.role.${user.role}`)}
      nav={nav}
      userName={user.fullName}
      userSubtitle={user.email}
      onSignOut={() => void logout()}
    >
      {canAccessPath(user.role, pathname) ? children : <ForbiddenState />}
    </AppShell>
  );
}

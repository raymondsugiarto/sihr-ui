"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { FullPageLoader } from "@/components/full-page-loader";
import { safeNextPath } from "@/lib/routes";

const SIGNED_IN_REDIRECT = ["/login", "/signup", "/forgot-password"];

function PublicOnlyInner({ children }: { children: React.ReactNode }) {
  const { state } = useAuth();
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const params = useSearchParams();
  const redirect = state.status === "authenticated" && SIGNED_IN_REDIRECT.includes(pathname);

  React.useEffect(() => {
    if (redirect) router.replace(safeNextPath(params.get("next")));
  }, [redirect, router, params]);

  if (state.status === "hydrating" || redirect) return <FullPageLoader />;
  return <>{children}</>;
}

/** Wraps the sign-in / sign-up pages: a signed-in user is sent into the portal. */
export function PublicOnly({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense fallback={<FullPageLoader />}>
      <PublicOnlyInner>{children}</PublicOnlyInner>
    </React.Suspense>
  );
}

"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { FullPageLoader } from "@/components/full-page-loader";
import { safeNextPath } from "@/lib/routes";

function Inner({ children }: { children: React.ReactNode }) {
  const { state } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const signedIn = state.status === "authenticated";
  React.useEffect(() => {
    if (signedIn) router.replace(safeNextPath(params.get("next")));
  }, [signedIn, router, params]);
  if (state.status === "hydrating" || signedIn) return <FullPageLoader />;
  return <>{children}</>;
}

export function PublicOnly({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense fallback={<FullPageLoader />}>
      <Inner>{children}</Inner>
    </React.Suspense>
  );
}

"use client";

import * as React from "react";
import { toast } from "sonner";
import { ApiError, toSessionTokens } from "@hr/api/core";
import {
  isTwoFactorChallenge,
  type LoginInput,
  type SessionOutput,
  type TwoFactorChallengeOutput,
  type UserOutput,
} from "@hr/api/platform";
import { useT } from "@hr/core/i18n";
import { api, onSessionExpired, SESSION_KEY, tokenStore } from "@/lib/api";
import { hasPermission, isPlatformRole, type Permission } from "@/lib/permissions";

export type AuthState =
  | { status: "hydrating" }
  | { status: "anonymous"; notice?: string }
  | { status: "authenticated"; user: UserOutput };

interface AuthContextValue {
  state: AuthState;
  user: UserOutput | null;
  can: (p: Permission) => boolean;
  /**
   * Password step. Resolves to null once signed in, or to the two-factor challenge that the second step
   * (verify, or set up then enable) must answer; no session exists until then.
   */
  login: (input: LoginInput) => Promise<TwoFactorChallengeOutput | null>;
  /** Stores a finished session (after the second factor passed) and signs in. */
  completeSignIn: (session: SessionOutput) => Promise<void>;
  logout: (notice?: string) => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

/** Platform (SaaS staff) session. Separate token store and endpoints from the Merchant Portal. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const t = useT();
  const [state, setState] = React.useState<AuthState>({ status: "hydrating" });

  const loadMe = React.useCallback(async () => {
    if (!tokenStore.read()) {
      setState({ status: "anonymous" });
      return;
    }
    try {
      const me = await api.auth.me();
      if (!isPlatformRole(me.role)) {
        tokenStore.write(null);
        setState({ status: "anonymous", notice: t("admin.notStaff") });
        return;
      }
      setState({ status: "authenticated", user: me });
    } catch (err) {
      setState({
        status: "anonymous",
        notice: err instanceof ApiError && err.code === "NETWORK_ERROR" ? err.message : undefined,
      });
    }
  }, [t]);

  React.useEffect(() => {
    void loadMe();
  }, [loadMe]);

  React.useEffect(
    () =>
      onSessionExpired(() => {
        setState({ status: "anonymous", notice: t("auth.sessionExpired") });
        toast.error(t("auth.sessionExpired"));
      }),
    [t],
  );

  React.useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== SESSION_KEY) return;
      if (e.newValue === null) setState({ status: "anonymous" });
      else if (e.oldValue === null) void loadMe();
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [loadMe]);

  const completeSignIn = React.useCallback(
    async (out: SessionOutput) => {
      if (!isPlatformRole(out.user.role)) {
        await api.auth.logout({ refreshToken: out.refreshToken }).catch(() => undefined);
        throw new Error(t("admin.notStaff"));
      }
      tokenStore.write(toSessionTokens(out));
      setState({ status: "authenticated", user: out.user });
    },
    [t],
  );

  const login = React.useCallback(
    async (input: LoginInput) => {
      const out = await api.auth.login(input);
      if (isTwoFactorChallenge(out)) return out;
      await completeSignIn(out);
      return null;
    },
    [completeSignIn],
  );

  const logout = React.useCallback(async (notice?: string) => {
    const tokens = tokenStore.read();
    tokenStore.write(null);
    if (tokens) await api.auth.logout({ refreshToken: tokens.refreshToken }).catch(() => undefined);
    setState({ status: "anonymous", notice });
  }, []);

  const value = React.useMemo<AuthContextValue>(() => {
    const user = state.status === "authenticated" ? state.user : null;
    return { state, user, can: (p) => hasPermission(user?.role, p), login, completeSignIn, logout };
  }, [state, login, completeSignIn, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

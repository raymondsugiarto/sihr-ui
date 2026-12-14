"use client";

import * as React from "react";
import { toast } from "sonner";
import { ApiError, isTenantBlockedError, toSessionTokens } from "@hr/api/core";
import type {
  LoginInput,
  LoginOutput,
  MeOutput,
  TenantRefOutput,
  UserOutput,
} from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { api, onSessionEvent, tokenStore } from "@/lib/api";
import { hasPermission, type Permission } from "@/lib/permissions";
import { decideLogin, rememberCompanyCode } from "@/lib/session";

export type AuthState =
  | { status: "hydrating" }
  | { status: "anonymous"; notice?: string }
  | { status: "authenticated"; user: UserOutput; tenant: TenantRefOutput }
  /** Valid credentials, but the company is suspended / trial ended / terminated. */
  | { status: "blocked"; message: string };

/** Thrown by `login` when an employee-role account tries to use the web portal. */
export class PortalNotAllowedError extends Error {
  constructor() {
    super("employee_role");
    this.name = "PortalNotAllowedError";
  }
}

interface AuthContextValue {
  state: AuthState;
  user: UserOutput | null;
  tenant: TenantRefOutput | null;
  can: (permission: Permission) => boolean;
  login: (input: LoginInput) => Promise<LoginOutput>;
  /** Stores a session obtained elsewhere (invite acceptance). */
  acceptSession: (out: LoginOutput) => Promise<void>;
  logout: (notice?: string) => Promise<void>;
  /** Re-reads /auth/me (after the user's own role/profile changed). */
  reload: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const t = useT();
  const [state, setState] = React.useState<AuthState>({ status: "hydrating" });

  const loadMe = React.useCallback(async () => {
    if (!tokenStore.read()) {
      setState({ status: "anonymous" });
      return;
    }
    try {
      const me: MeOutput = await api.auth.me();
      if (!decideLogin(me).ok) {
        tokenStore.write(null);
        setState({ status: "anonymous", notice: t("auth.employeeNotAllowed") });
        return;
      }
      setState({ status: "authenticated", user: me.user, tenant: me.tenant });
    } catch (err) {
      if (isTenantBlockedError(err)) setState({ status: "blocked", message: err.message });
      else if (err instanceof ApiError && err.status === 401) setState({ status: "anonymous" });
      else if (err instanceof ApiError && err.code === "NETWORK_ERROR") {
        // Keep the tokens; show the network problem on the sign-in page.
        setState({ status: "anonymous", notice: err.message });
      } else setState({ status: "anonymous" });
    }
  }, [t]);

  React.useEffect(() => {
    void loadMe();
  }, [loadMe]);

  // Session-level events from the API client (refresh failed, tenant suspended mid-session).
  React.useEffect(
    () =>
      onSessionEvent((e) => {
        if (e.type === "expired") {
          setState({ status: "anonymous", notice: t("auth.sessionExpired") });
          toast.error(t("auth.sessionExpired"));
        } else {
          setState({ status: "blocked", message: e.message });
        }
      }),
    [t],
  );

  // Another tab signed out (or in): follow it.
  React.useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== "hr.merchant.session") return;
      if (e.newValue === null) setState({ status: "anonymous" });
      else if (e.oldValue === null) void loadMe();
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [loadMe]);

  const revoke = React.useCallback(async () => {
    const tokens = tokenStore.read();
    tokenStore.write(null);
    if (tokens) await api.auth.logout({ refreshToken: tokens.refreshToken }).catch(() => undefined);
  }, []);

  const acceptSession = React.useCallback(
    async (out: LoginOutput) => {
      tokenStore.write(toSessionTokens(out));
      if (!decideLogin(out).ok) {
        await revoke();
        throw new PortalNotAllowedError();
      }
      rememberCompanyCode(out.tenant.code);
      setState({ status: "authenticated", user: out.user, tenant: out.tenant });
    },
    [revoke],
  );

  const login = React.useCallback(
    async (input: LoginInput) => {
      const out = await api.auth.login(input);
      await acceptSession(out);
      return out;
    },
    [acceptSession],
  );

  const logout = React.useCallback(
    async (notice?: string) => {
      await revoke();
      setState({ status: "anonymous", notice });
    },
    [revoke],
  );

  const value = React.useMemo<AuthContextValue>(() => {
    const user = state.status === "authenticated" ? state.user : null;
    const tenant = state.status === "authenticated" ? state.tenant : null;
    return {
      state,
      user,
      tenant,
      can: (p) => hasPermission(user?.role, p),
      login,
      acceptSession,
      logout,
      reload: loadMe,
    };
  }, [state, login, acceptSession, logout, loadMe]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

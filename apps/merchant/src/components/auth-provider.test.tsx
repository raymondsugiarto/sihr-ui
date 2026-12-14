import * as React from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { tokenStore } from "@/lib/api";
import { readRememberedCompanyCode } from "@/lib/session";
import { AuthProvider, PortalNotAllowedError, useAuth } from "./auth-provider";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

function envelope(status: number, data: unknown, code = "SUCCESS", message = "success") {
  return new Response(JSON.stringify({ code, message, errors: [], data, timestamp: "" }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function loginOutput(role: string) {
  return {
    accessToken: `access-${role}`,
    refreshToken: `refresh-${role}`,
    tokenType: "Bearer",
    expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    expiresInSeconds: 900,
    user: {
      id: "u1",
      employeeId: null,
      email: "a@acme.test",
      fullName: "Ani",
      role,
      status: "active",
      deviceBound: false,
      lastLoginAt: null,
      createdAt: "",
      updatedAt: "",
    },
    tenant: { id: "t1", code: "ACME", name: "Acme" },
  };
}

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <I18nProvider>
    <AuthProvider>{children}</AuthProvider>
  </I18nProvider>
);

describe("AuthProvider", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    window.localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("starts anonymous without a stored session", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.state.status).toBe("anonymous"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("signs in a manager, stores the session and remembers the company code", async () => {
    fetchMock.mockResolvedValueOnce(envelope(200, loginOutput("manager")));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.state.status).toBe("anonymous"));
    await act(async () => {
      await result.current.login({ companyCode: "ACME", email: "a@acme.test", password: "x" });
    });
    expect(result.current.state.status).toBe("authenticated");
    expect(result.current.can("attendance.review")).toBe(true);
    expect(result.current.can("user.manage")).toBe(false);
    expect(tokenStore.read()?.refreshToken).toBe("refresh-manager");
    expect(readRememberedCompanyCode()).toBe("ACME");
  });

  it("refuses employee-role accounts and revokes their fresh session", async () => {
    fetchMock.mockResolvedValueOnce(envelope(200, loginOutput("employee")));
    fetchMock.mockResolvedValueOnce(envelope(200, undefined, "SUCCESS", "signed out"));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.state.status).toBe("anonymous"));
    let error: unknown;
    await act(async () => {
      error = await result.current
        .login({ companyCode: "ACME", email: "e@acme.test", password: "x" })
        .catch((e: unknown) => e);
    });
    expect(error).toBeInstanceOf(PortalNotAllowedError);
    expect(tokenStore.read()).toBeNull();
    const logoutCall = fetchMock.mock.calls[1];
    expect(String(logoutCall?.[0])).toContain("/auth/logout");
    expect(JSON.parse(String(logoutCall?.[1]?.body))).toEqual({ refreshToken: "refresh-employee" });
  });

  it("restores a stored session via /auth/me", async () => {
    tokenStore.write({
      accessToken: "a",
      refreshToken: "r",
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
    });
    const me = loginOutput("hr");
    fetchMock.mockResolvedValueOnce(envelope(200, { user: me.user, tenant: me.tenant }));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.state.status).toBe("authenticated"));
    expect(result.current.user?.role).toBe("hr");
  });

  it("shows the blocked state for a suspended company", async () => {
    tokenStore.write({
      accessToken: "a",
      refreshToken: "r",
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
    });
    fetchMock.mockResolvedValueOnce(
      envelope(
        403,
        undefined,
        "FORBIDDEN",
        "your company account is suspended; please contact your administrator",
      ),
    );
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.state.status).toBe("blocked"));
  });

  it("ends the session when the refresh token is rejected", async () => {
    tokenStore.write({
      accessToken: "a",
      refreshToken: "r",
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
    });
    fetchMock.mockImplementation(async (input) =>
      String(input).includes("/auth/refresh")
        ? envelope(401, undefined, "UNAUTHORIZED", "invalid or expired refresh token")
        : envelope(401, undefined, "UNAUTHORIZED", "invalid or expired token"),
    );
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.state.status).toBe("anonymous"));
    expect(tokenStore.read()).toBeNull();
  });
});

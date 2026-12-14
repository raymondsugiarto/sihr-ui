import * as React from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { AuthProvider, useAuth } from "./auth-provider";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

function envelope(status: number, data: unknown, code = "SUCCESS", message = "success") {
  return new Response(JSON.stringify({ code, message, errors: [], data, timestamp: "" }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const user = (role: string) => ({
  id: "p1",
  email: "ops@saas.test",
  fullName: "Ops",
  role,
  status: "active",
  lastLoginAt: null,
  createdAt: "",
  updatedAt: "",
});
const login = (role: string) => ({
  accessToken: "pa",
  refreshToken: "pr",
  tokenType: "Bearer",
  expiresAt: new Date(Date.now() + 600_000).toISOString(),
  expiresInSeconds: 600,
  user: user(role),
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <I18nProvider>
    <AuthProvider>{children}</AuthProvider>
  </I18nProvider>
);

describe("platform AuthProvider", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    window.localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("logs in on /platform/auth/login without a company code and keeps tokens apart from the merchant portal", async () => {
    fetchMock.mockResolvedValueOnce(envelope(200, login("finance")));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.state.status).toBe("anonymous"));
    await act(async () => {
      await result.current.login({ email: "ops@saas.test", password: "x" });
    });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toContain("/api/v1/platform/auth/login");
    expect(JSON.parse(String(init?.body))).toEqual({ email: "ops@saas.test", password: "x" });
    expect(window.localStorage.getItem("hr.admin.session")).toContain("pr");
    expect(window.localStorage.getItem("hr.merchant.session")).toBeNull();
    expect(result.current.can("tenant.plan")).toBe(true);
    expect(result.current.can("tenant.status")).toBe(false);
  });

  it("ignores a merchant session entirely", async () => {
    window.localStorage.setItem(
      "hr.merchant.session",
      JSON.stringify({
        accessToken: "m",
        refreshToken: "m",
        expiresAt: new Date(Date.now() + 600_000).toISOString(),
      }),
    );
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.state.status).toBe("anonymous"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses a non-platform role", async () => {
    fetchMock.mockResolvedValueOnce(envelope(200, login("tenant_admin")));
    fetchMock.mockResolvedValueOnce(envelope(200, undefined));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.state.status).toBe("anonymous"));
    let err: unknown;
    await act(async () => {
      err = await result.current.login({ email: "a", password: "b" }).catch((e: unknown) => e);
    });
    expect(err).toBeInstanceOf(Error);
    expect(window.localStorage.getItem("hr.admin.session")).toBeNull();
  });
});

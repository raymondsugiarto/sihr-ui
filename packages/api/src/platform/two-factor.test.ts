import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "../core/client";
import { createMemoryTokenStore } from "../core/token-store";
import { createPlatformApi, isTwoFactorChallenge, type LoginOutput } from "./index";

function setup(data: unknown) {
  const calls: Array<{ url: string; method: string; body?: string; auth?: string }> = [];
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
    calls.push({
      url: String(url),
      method: init.method ?? "GET",
      body: typeof init.body === "string" ? init.body : undefined,
      auth: new Headers(init.headers).get("Authorization") ?? undefined,
    });
    const body = { code: "SUCCESS", message: "", errors: [], data, timestamp: "" };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  const client = createApiClient({
    baseUrl: "http://api.test/api/v1",
    tokenStore: createMemoryTokenStore(),
    refreshPath: "/platform/auth/refresh",
    fetch: fetchMock as unknown as typeof fetch,
  });
  return { api: createPlatformApi(client), calls };
}

describe("platform two-factor client", () => {
  it("tells a challenge from a finished session", () => {
    const challenge: LoginOutput = {
      twoFactor: "verify",
      challengeToken: "c",
      challengeExpiresAt: "2026-12-14T00:00:00Z",
    };
    const session = {
      accessToken: "a",
      refreshToken: "r",
      tokenType: "Bearer",
      expiresAt: "2026-12-14T00:00:00Z",
      expiresInSeconds: 600,
      user: {},
    } as unknown as LoginOutput;
    expect(isTwoFactorChallenge(challenge)).toBe(true);
    expect(isTwoFactorChallenge(session)).toBe(false);
  });

  it("posts the challenge to the three second-factor endpoints without a bearer token", async () => {
    const { api, calls } = setup({});
    await api.auth.setupTwoFactor("chal");
    await api.auth.enableTwoFactor("chal", "123456");
    await api.auth.verifyTwoFactor({ challengeToken: "chal", recoveryCode: "abcde-fghij" });
    expect(calls.map((c) => [c.method, new URL(c.url).pathname])).toEqual([
      ["POST", "/api/v1/platform/auth/2fa/setup"],
      ["POST", "/api/v1/platform/auth/2fa/enable"],
      ["POST", "/api/v1/platform/auth/2fa/verify"],
    ]);
    expect(calls.map((c) => JSON.parse(c.body ?? "{}"))).toEqual([
      { challengeToken: "chal" },
      { challengeToken: "chal", code: "123456" },
      { challengeToken: "chal", recoveryCode: "abcde-fghij" },
    ]);
    expect(calls.every((c) => c.auth === undefined)).toBe(true);
  });

  it("resets another user's second factor", async () => {
    const { api, calls } = setup({});
    await api.users.resetTwoFactor("11111111-1111-4111-8111-111111111111");
    expect(calls[0]?.method).toBe("POST");
    expect(new URL(calls[0]?.url ?? "").pathname).toBe(
      "/api/v1/platform/users/11111111-1111-4111-8111-111111111111/reset-two-factor",
    );
  });
});

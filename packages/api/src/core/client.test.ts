import { describe, expect, it, vi } from "vitest";
import { createApiClient, unwrap } from "./client";
import { ApiError, isTenantBlockedError, parseRowErrors } from "./error";
import { createMemoryTokenStore, type SessionTokens } from "./token-store";

const NOW = Date.parse("2026-11-30T10:00:00Z");

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function ok<T>(data: T) {
  return json(200, { code: "SUCCESS", message: "success", errors: [], data, timestamp: "" });
}

function fail(status: number, code: string, message: string, errors: unknown[] = []) {
  return json(status, { code, message, errors, timestamp: "" });
}

function tokens(access: string, refresh: string, expiresInMs = 10 * 60_000): SessionTokens {
  return {
    accessToken: access,
    refreshToken: refresh,
    expiresAt: new Date(NOW + expiresInMs).toISOString(),
  };
}

function refreshed(access: string, refresh: string) {
  return ok({
    accessToken: access,
    refreshToken: refresh,
    tokenType: "Bearer",
    expiresAt: new Date(NOW + 15 * 60_000).toISOString(),
    expiresInSeconds: 900,
  });
}

function setup(
  initial: SessionTokens | null,
  handler: (url: string, init: RequestInit) => Response,
) {
  const store = createMemoryTokenStore(initial);
  const calls: Array<{ url: string; auth: string | null; body: string | null }> = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    const headers = (init.headers ?? {}) as Record<string, string>;
    calls.push({ url, auth: headers.Authorization ?? null, body: (init.body as string) ?? null });
    return handler(url, init);
  });
  const onSessionExpired = vi.fn();
  const onError = vi.fn();
  const client = createApiClient({
    baseUrl: "/api/v1",
    tokenStore: store,
    refreshPath: "/auth/refresh",
    fetch: fetchMock as unknown as typeof fetch,
    now: () => NOW,
    onSessionExpired,
    onError,
  });
  return { client, store, calls, onSessionExpired, onError };
}

describe("api client: envelope", () => {
  it("unwraps data and sends the bearer token", async () => {
    const { client, calls } = setup(tokens("a1", "r1"), () => ok({ hello: "world" }));
    const res = unwrap(await client.get<{ hello: string }>("/company"));
    expect(res.hello).toBe("world");
    expect(calls[0]?.auth).toBe("Bearer a1");
    expect(calls[0]?.url).toBe("http://localhost/api/v1/company");
  });

  it("serialises query params and skips empty values", async () => {
    const { client, calls } = setup(tokens("a1", "r1"), () => ok({}));
    await client.get("/employees", { query: { search: "", page: 2, status: undefined, q: "x y" } });
    expect(calls[0]?.url).toBe("http://localhost/api/v1/employees?page=2&q=x+y");
  });

  it("maps 422 field errors to ApiError.fieldMap", async () => {
    const { client } = setup(tokens("a1", "r1"), () =>
      fail(422, "VALIDATION_ERROR", "request validation failed", [
        { field: "companyCode", message: "must be at least 4" },
        { field: "emergencyContact.phone", message: "must be at most 50" },
      ]),
    );
    const err = await client.post("/x", {}).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    const e = err as ApiError;
    expect(e.status).toBe(422);
    expect(e.code).toBe("VALIDATION_ERROR");
    expect(e.fieldMap).toEqual({
      companyCode: "must be at least 4",
      "emergencyContact.phone": "must be at most 50",
    });
  });

  it("treats 204 as success without a body", async () => {
    const { client } = setup(tokens("a1", "r1"), () => new Response(null, { status: 204 }));
    const res = await client.delete("/departments/1");
    expect(res.code).toBe("SUCCESS");
  });

  it("does not send a token for public endpoints", async () => {
    const { client, calls } = setup(tokens("a1", "r1"), () => ok({}));
    await client.post("/auth/login", { email: "a" }, { auth: false });
    expect(calls[0]?.auth).toBeNull();
  });

  it("maps fetch failures to NETWORK_ERROR", async () => {
    const { client } = setup(tokens("a1", "r1"), () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(client.get("/x")).rejects.toMatchObject({ code: "NETWORK_ERROR", status: 0 });
  });
});

describe("api client: refresh handling", () => {
  it("refreshes once on 401 and retries with the new access token", async () => {
    const { client, store, calls } = setup(tokens("old", "r1"), (url, init) => {
      const auth = (init.headers as Record<string, string>).Authorization;
      if (url.endsWith("/auth/refresh")) return refreshed("new", "r2");
      return auth === "Bearer new"
        ? ok({ ok: true })
        : fail(401, "UNAUTHORIZED", "invalid or expired token");
    });
    const res = unwrap(await client.get<{ ok: boolean }>("/employees"));
    expect(res.ok).toBe(true);
    expect(calls.map((c) => c.url.replace("http://localhost/api/v1", ""))).toEqual([
      "/employees",
      "/auth/refresh",
      "/employees",
    ]);
    expect(JSON.parse(calls[1]?.body ?? "{}")).toEqual({ refreshToken: "r1" });
    expect(store.read()?.refreshToken).toBe("r2");
  });

  it("refreshes proactively when the access token is about to expire", async () => {
    const { client, calls } = setup(tokens("old", "r1", 5_000), (url) =>
      url.endsWith("/auth/refresh") ? refreshed("new", "r2") : ok({}),
    );
    await client.get("/company");
    expect(calls[0]?.url).toContain("/auth/refresh");
    expect(calls[1]?.auth).toBe("Bearer new");
  });

  it("uses a single refresh for concurrent 401s (no refresh-token replay)", async () => {
    let refreshCount = 0;
    const { client } = setup(tokens("old", "r1"), (url, init) => {
      const auth = (init.headers as Record<string, string>).Authorization;
      if (url.endsWith("/auth/refresh")) {
        refreshCount++;
        return refreshed("new", "r2");
      }
      return auth === "Bearer new" ? ok({}) : fail(401, "UNAUTHORIZED", "expired");
    });
    await Promise.all([client.get("/a"), client.get("/b"), client.get("/c")]);
    expect(refreshCount).toBe(1);
  });

  it("does not refresh again when another tab already rotated the token", async () => {
    const store = createMemoryTokenStore(tokens("old", "r1"));
    let refreshCount = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      const auth = (init.headers as Record<string, string>).Authorization;
      if (url.endsWith("/auth/refresh")) {
        refreshCount++;
        return refreshed("x", "y");
      }
      if (auth === "Bearer old") {
        // Meanwhile another tab rotated the session and wrote the shared store.
        store.write(tokens("other-tab", "r2"));
        return fail(401, "UNAUTHORIZED", "expired");
      }
      return ok({ by: auth });
    });
    const client = createApiClient({
      baseUrl: "/api/v1",
      tokenStore: store,
      refreshPath: "/auth/refresh",
      fetch: fetchMock as unknown as typeof fetch,
      now: () => NOW,
    });
    const res = unwrap(await client.get<{ by: string }>("/x"));
    expect(res.by).toBe("Bearer other-tab");
    expect(refreshCount).toBe(0);
  });

  it("ends the session when the refresh token is rejected (expired or reused)", async () => {
    const { client, store, onSessionExpired } = setup(tokens("old", "r1"), (url) =>
      url.endsWith("/auth/refresh")
        ? fail(401, "UNAUTHORIZED", "invalid or expired refresh token")
        : fail(401, "UNAUTHORIZED", "invalid or expired token"),
    );
    await expect(client.get("/employees")).rejects.toMatchObject({ status: 401 });
    expect(store.read()).toBeNull();
    expect(onSessionExpired).toHaveBeenCalledWith("expired");
  });

  it("keeps the session on a network failure during refresh", async () => {
    const { client, store, onSessionExpired } = setup(tokens("old", "r1"), (url) => {
      if (url.endsWith("/auth/refresh")) throw new TypeError("offline");
      return fail(401, "UNAUTHORIZED", "expired");
    });
    await expect(client.get("/employees")).rejects.toMatchObject({ status: 401 });
    expect(store.read()?.refreshToken).toBe("r1");
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("does not try to refresh without a session", async () => {
    const { client, calls } = setup(null, () => fail(401, "UNAUTHORIZED", "missing bearer token"));
    await expect(client.get("/auth/me")).rejects.toMatchObject({ status: 401 });
    expect(calls).toHaveLength(1);
  });

  it("reports errors of authenticated calls through onError (e.g. suspended tenant)", async () => {
    const { client, onError } = setup(tokens("a", "r"), () =>
      fail(
        403,
        "FORBIDDEN",
        "your company account is suspended; please contact your administrator",
      ),
    );
    const err = await client.get("/employees").catch((e: unknown) => e);
    expect(isTenantBlockedError(err)).toBe(true);
    expect(onError).toHaveBeenCalledTimes(1);
  });
});

describe("error helpers", () => {
  it("recognises tenant lifecycle 403s only", () => {
    expect(
      isTenantBlockedError(
        new ApiError(
          403,
          "FORBIDDEN",
          "your company's trial has ended; please contact your administrator",
        ),
      ),
    ).toBe(true);
    expect(
      isTenantBlockedError(
        new ApiError(403, "FORBIDDEN", "your company account is no longer active"),
      ),
    ).toBe(true);
    expect(
      isTenantBlockedError(new ApiError(403, "FORBIDDEN", "your role does not allow this action")),
    ).toBe(false);
    expect(isTenantBlockedError(new Error("x"))).toBe(false);
  });

  it("parses CSV import row errors", () => {
    expect(
      parseRowErrors([
        { field: "row 5: email", message: "must be a valid email address" },
        { field: "row 2: joinDate", message: "is required" },
        { field: "file", message: "is required" },
      ]),
    ).toEqual([
      { row: null, column: "file", message: "is required" },
      { row: 2, column: "joinDate", message: "is required" },
      { row: 5, column: "email", message: "must be a valid email address" },
    ]);
  });
});

import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "../core/client";
import { createMemoryTokenStore } from "../core/token-store";
import { createNotificationApi } from "./notifications";

function setup(data: unknown = { items: [] }) {
  const calls: Array<{ url: string; method: string }> = [];
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), method: init.method ?? "GET" });
    const body = { code: "SUCCESS", message: "", errors: [], data, timestamp: "" };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  const client = createApiClient({
    baseUrl: "/api/v1",
    tokenStore: createMemoryTokenStore(),
    refreshPath: "/auth/refresh",
    fetch: fetchMock as unknown as typeof fetch,
  });
  return { api: createNotificationApi(client), calls };
}

describe("notification api paths", () => {
  it("lists with the unread filter and pagination", async () => {
    const { api, calls } = setup();
    await api.list({ unreadOnly: true, page: 2, pageSize: 20 });
    expect(calls[0]?.method).toBe("GET");
    expect(calls[0]?.url).toContain("/api/v1/notifications?unreadOnly=true&page=2&pageSize=20");
  });

  it("reads the unread count", async () => {
    const { api, calls } = setup({ count: 4 });
    await expect(api.unreadCount()).resolves.toEqual({ count: 4 });
    expect(calls[0]?.url).toContain("/api/v1/notifications/unread-count");
  });

  it("marks one and all as read with POST", async () => {
    const { api, calls } = setup({ updated: 3 });
    await api.markRead("a/b");
    await expect(api.markAllRead()).resolves.toEqual({ updated: 3 });
    expect(calls[0]).toMatchObject({ method: "POST" });
    expect(calls[0]?.url).toContain("/notifications/a%2Fb/read");
    expect(calls[1]).toMatchObject({ method: "POST" });
    expect(calls[1]?.url).toContain("/notifications/read-all");
  });
});

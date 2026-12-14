import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "../core/client";
import { createMemoryTokenStore } from "../core/token-store";
import { createOvertimeApi } from "./overtime";

function setup() {
  const calls: Array<{ url: string; method: string; body?: string }> = [];
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
    calls.push({
      url: String(url),
      method: init.method ?? "GET",
      body: typeof init.body === "string" ? init.body : undefined,
    });
    const body = { code: "SUCCESS", message: "", errors: [], data: { items: [] }, timestamp: "" };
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
  return { api: createOvertimeApi(client), calls };
}

describe("overtime api paths", () => {
  it("calls rules, inbox, list and decision endpoints", async () => {
    const { api, calls } = setup();
    await api.getRules();
    await api.updateRules({
      minDurationMinutes: 30,
      maxHoursPerDay: 4,
      maxHoursPerMonth: 40,
      roundingMinutes: 15,
      roundingMode: "down",
    });
    await api.inbox({ page: 2, pageSize: 20, source: "claim" });
    await api.listRequests({ status: "approved", departmentId: "d1", startDate: "2026-12-01" });
    await api.rejectRequest("a/b", { note: "no" });
    await api.cancelRequest("x", { note: "oops" });
    expect(calls[0]).toMatchObject({ method: "GET" });
    expect(calls[0]?.url).toContain("/api/v1/overtime-rules");
    expect(calls[1]).toMatchObject({ method: "PUT" });
    expect(JSON.parse(calls[1]?.body ?? "{}")).toMatchObject({ roundingMinutes: 15 });
    expect(calls[2]?.url).toContain("/overtime-requests/inbox?page=2&pageSize=20&source=claim");
    expect(calls[3]?.url).toContain(
      "/overtime-requests?status=approved&departmentId=d1&startDate=2026-12-01",
    );
    expect(calls[4]?.url).toContain("/overtime-requests/a%2Fb/reject");
    expect(calls[5]?.url).toContain("/overtime-requests/x/cancel");
  });

  it("calls the summary with the month filter and the export route", async () => {
    const { api, calls } = setup();
    await api.summary({ month: "2026-12", departmentId: "d1", page: 1, pageSize: 100 });
    expect(calls[0]?.url).toContain("/overtime-summary?month=2026-12&departmentId=d1&page=1");
  });
});

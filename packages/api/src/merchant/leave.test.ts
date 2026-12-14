import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "../core/client";
import { createMemoryTokenStore } from "../core/token-store";
import { createLeaveApi, leaveRequestBody } from "./leave";

describe("leaveRequestBody", () => {
  it("sends JSON fields when there is no file", () => {
    const body = leaveRequestBody({
      leaveTypeId: "t1",
      startDate: "2026-12-01",
      endDate: "2026-12-02",
      reason: "Family trip",
    });
    expect(body).toEqual({
      leaveTypeId: "t1",
      startDate: "2026-12-01",
      endDate: "2026-12-02",
      reason: "Family trip",
    });
  });

  it("builds multipart with the backend form names when a file is attached", () => {
    const file = new File(["x"], "note.pdf", { type: "application/pdf" });
    const body = leaveRequestBody({
      leaveTypeId: "t1",
      startDate: "2026-12-01",
      endDate: "2026-12-01",
      startHalfDay: true,
      reason: "Doctor",
      file,
    });
    expect(body).toBeInstanceOf(FormData);
    const form = body as FormData;
    expect(form.get("leaveTypeId")).toBe("t1");
    expect(form.get("startHalfDay")).toBe("true");
    expect(form.get("endHalfDay")).toBe("false");
    expect((form.get("file") as File).name).toBe("note.pdf");
  });

  it("passes the on-behalf fields in both bodies, and only when set", () => {
    const base = {
      leaveTypeId: "t1",
      startDate: "2026-12-01",
      endDate: "2026-12-01",
      reason: "Call",
    };
    expect(leaveRequestBody({ ...base, employeeId: "e1", approve: true })).toMatchObject({
      employeeId: "e1",
      approve: true,
    });
    const file = new File(["x"], "n.pdf", { type: "application/pdf" });
    const form = leaveRequestBody({ ...base, employeeId: "e1", approve: true, file }) as FormData;
    expect(form.get("employeeId")).toBe("e1");
    expect(form.get("approve")).toBe("true");
    const own = leaveRequestBody({ ...base, file }) as FormData;
    expect(own.has("employeeId")).toBe(false);
    expect(own.has("approve")).toBe(false);
  });
});

describe("leave api paths", () => {
  function setup() {
    const calls: Array<{ url: string; method: string }> = [];
    const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url: String(url), method: init.method ?? "GET" });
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
    return { api: createLeaveApi(client), calls };
  }

  it("calls the inbox, cancel and calendar endpoints with query params", async () => {
    const { api, calls } = setup();
    await api.inbox({ page: 2, pageSize: 20 });
    await api.cancelRequest("a/b", { note: "x" });
    await api.calendar({ startDate: "2026-12-01", endDate: "2026-12-31", status: "pending" });
    expect(calls[0]?.url).toContain("/api/v1/leave-requests/inbox?page=2&pageSize=20");
    expect(calls[1]).toMatchObject({ method: "POST" });
    expect(calls[1]?.url).toContain("/leave-requests/a%2Fb/cancel");
    expect(calls[2]?.url).toContain(
      "/leave-calendar?startDate=2026-12-01&endDate=2026-12-31&status=pending",
    );
  });

  it("exports as CSV by default and as Excel on request", async () => {
    const { api, calls } = setup();
    await api.exportBalances({ year: 2026 });
    await api.exportBalances({ year: 2026 }, "xlsx");
    expect(calls[0]?.url).toContain("/leave-balances/export?year=2026&format=csv");
    expect(calls[1]?.url).toContain("/leave-balances/export?year=2026&format=xlsx");
  });

  it("sends the allocate-year options", async () => {
    const calls: Array<{ body?: string }> = [];
    const client = createApiClient({
      baseUrl: "/api/v1",
      tokenStore: createMemoryTokenStore(),
      refreshPath: "/auth/refresh",
      fetch: (async (_u: string, init: RequestInit) => {
        calls.push({ body: typeof init.body === "string" ? init.body : undefined });
        return new Response(
          JSON.stringify({ code: "SUCCESS", message: "", errors: [], data: {}, timestamp: "" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }) as unknown as typeof fetch,
    });
    await createLeaveApi(client).allocateYear({
      year: 2027,
      proRate: true,
      carryOver: true,
      carryOverMax: 5,
    });
    expect(JSON.parse(calls[0]?.body ?? "{}")).toEqual({
      year: 2027,
      proRate: true,
      carryOver: true,
      carryOverMax: 5,
    });
  });
});

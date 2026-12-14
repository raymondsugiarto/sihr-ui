import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "../core/client";
import { createMemoryTokenStore } from "../core/token-store";
import { createAttendanceApi } from "./attendance";

function setup() {
  const calls: Array<{ url: string; method: string; body?: unknown }> = [];
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), method: init.method ?? "GET", body: init.body });
    const body = { code: "SUCCESS", message: "", errors: [], data: {}, timestamp: "" };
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
  return { api: createAttendanceApi(client), calls };
}

describe("attendance proof photo and exports", () => {
  it("uploads the photo as multipart and reads it back", async () => {
    const { api, calls } = setup();
    const file = new File(["x"], "me.png", { type: "image/png" });
    await api.attachEventPhoto("ev1", file);
    await api.eventPhoto("ev1");
    expect(calls[0]).toMatchObject({ method: "POST" });
    expect(calls[0]?.url).toContain("/attendance-events/ev1/photo");
    expect((calls[0]?.body as FormData).get("file")).toBeInstanceOf(File);
    expect(calls[1]).toMatchObject({ method: "GET" });
    expect(calls[1]?.url).toContain("/attendance-events/ev1/photo");
  });

  it("asks for the Excel format when told to", async () => {
    const { api, calls } = setup();
    await api.exportDays({ date: "2026-12-01" }, "xlsx");
    await api.exportDays({ date: "2026-12-01" });
    expect(calls[0]?.url).toContain("/attendance-days/export?date=2026-12-01&format=xlsx");
    expect(calls[1]?.url).toContain("format=csv");
  });
});

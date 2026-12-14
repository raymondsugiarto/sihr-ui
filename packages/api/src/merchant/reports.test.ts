import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "../core/client";
import { createMemoryTokenStore } from "../core/token-store";
import { createReportApi } from "./reports";

function setup() {
  const calls: string[] = [];
  const fetchMock = vi.fn(async (url: string) => {
    calls.push(String(url));
    if (String(url).includes("/export")) {
      return new Response("a,b\n", {
        status: 200,
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": 'attachment; filename="report.csv"',
        },
      });
    }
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
  return { api: createReportApi(client), calls };
}

describe("report api paths", () => {
  it("calls the dashboard with the optional date", async () => {
    const { api, calls } = setup();
    await api.dashboard("2026-12-14");
    await api.dashboard();
    expect(calls[0]).toContain("/api/v1/reports/dashboard?date=2026-12-14");
    expect(calls[1]).toMatch(/\/api\/v1\/reports\/dashboard$/);
  });

  it("calls the summaries with filters and paging", async () => {
    const { api, calls } = setup();
    await api.attendanceSummary({
      from: "2026-12-01",
      to: "2026-12-31",
      departmentId: "d1",
      page: 2,
      pageSize: 50,
    });
    await api.leaveSummary({ from: "2026-01-01", to: "2026-12-31", leaveTypeId: "lt1" });
    await api.headcount({ asOf: "2026-12-14" });
    expect(calls[0]).toContain(
      "/reports/attendance-summary?from=2026-12-01&to=2026-12-31&departmentId=d1&page=2&pageSize=50",
    );
    expect(calls[1]).toContain(
      "/reports/leave-summary?from=2026-01-01&to=2026-12-31&leaveTypeId=lt1",
    );
    expect(calls[2]).toContain("/reports/headcount?asOf=2026-12-14");
  });

  it("downloads exports with the format and the same filters", async () => {
    const { api, calls } = setup();
    const file = await api.exportAttendanceSummary(
      { from: "2026-12-01", to: "2026-12-31", employeeId: "e1" },
      "xlsx",
    );
    await api.exportLeaveSummary({ from: "2026-01-01", to: "2026-02-01" });
    await api.exportHeadcount({ asOf: "2026-12-14" }, "csv");
    expect(file.filename).toBe("report.csv");
    expect(calls[0]).toContain(
      "/reports/attendance-summary/export?from=2026-12-01&to=2026-12-31&employeeId=e1&format=xlsx",
    );
    expect(calls[1]).toContain(
      "/reports/leave-summary/export?from=2026-01-01&to=2026-02-01&format=csv",
    );
    expect(calls[2]).toContain("/reports/headcount/export?asOf=2026-12-14&format=csv");
  });
});

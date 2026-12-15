import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "../core/client";
import { createMemoryTokenStore } from "../core/token-store";
import { createBillingApi } from "./billing";

function setup() {
  const calls: string[] = [];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push(`${init?.method ?? "GET"} ${String(url).replace(/^https?:\/\/[^/]+/, "")}`);
    if (String(url).endsWith("/pdf")) {
      return new Response("%PDF", {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="INV-1.pdf"',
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
  return { api: createBillingApi(client), calls };
}

describe("merchant billing api", () => {
  it("reads the plan, usage and invoices", async () => {
    const { api, calls } = setup();
    await api.plan();
    await api.usage();
    await api.invoices.list({ status: "overdue", page: 2, pageSize: 10 });
    await api.invoices.get("i/1");
    expect(calls).toEqual([
      "GET /api/v1/billing/plan",
      "GET /api/v1/billing/usage",
      "GET /api/v1/billing/invoices?status=overdue&page=2&pageSize=10",
      "GET /api/v1/billing/invoices/i%2F1",
    ]);
  });

  it("downloads the invoice PDF", async () => {
    const { api, calls } = setup();
    const file = await api.invoices.pdf("i1");
    expect(file.filename).toBe("INV-1.pdf");
    expect(calls).toEqual(["GET /api/v1/billing/invoices/i1/pdf"]);
  });
});

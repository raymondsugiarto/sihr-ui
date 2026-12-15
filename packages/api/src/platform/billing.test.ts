import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "../core/client";
import { createMemoryTokenStore } from "../core/token-store";
import { createBillingApi } from "./billing";

interface Call {
  method: string;
  url: string;
  body: unknown;
}

function setup() {
  const calls: Call[] = [];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({
      method: init?.method ?? "GET",
      url: String(url).replace(/^https?:\/\/[^/]+/, ""),
      body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
    });
    if (String(url).includes("/pdf") || String(url).includes("/export")) {
      return new Response("%PDF", {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="INV-2026-000001.pdf"',
        },
      });
    }
    if (init?.method === "DELETE") return new Response(null, { status: 204 });
    const body = { code: "SUCCESS", message: "", errors: [], data: { items: [] }, timestamp: "" };
    return new Response(JSON.stringify(body), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  const client = createApiClient({
    baseUrl: "/api/v1",
    tokenStore: createMemoryTokenStore(),
    refreshPath: "/platform/auth/refresh",
    fetch: fetchMock as unknown as typeof fetch,
  });
  return { api: createBillingApi(client), calls };
}

describe("platform billing api", () => {
  it("reads and replaces the settings and reads the summary", async () => {
    const { api, calls } = setup();
    await api.settings.get();
    await api.settings.update({
      sellerName: "Acme",
      sellerAddress: "",
      sellerTaxId: "",
      bankName: "BCA",
      bankAccountNumber: "123",
      bankAccountHolder: "Acme",
      paymentInstructions: "",
      taxEnabled: true,
      taxPercent: 11,
      dueDays: 14,
      invoicePrefix: "INV",
    });
    await api.summary();
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      "GET /api/v1/platform/billing/settings",
      "PUT /api/v1/platform/billing/settings",
      "GET /api/v1/platform/billing/summary",
    ]);
    expect(calls[1]?.body).toMatchObject({ invoicePrefix: "INV", taxPercent: 11 });
  });

  it("calls the price book endpoints", async () => {
    const { api, calls } = setup();
    await api.planPrices.list({ planId: "p1", page: 2, pageSize: 50 });
    await api.planPrices.get("a/b");
    await api.planPrices.create({
      planId: "p1",
      monthlyPrice: 1,
      annualPrice: 10,
      perEmployeePrice: 0,
      includedEmployees: 5,
      effectiveFrom: "2027-01-01",
      note: "",
    });
    await api.planPrices.update("x1", {
      monthlyPrice: 2,
      annualPrice: 20,
      perEmployeePrice: 0,
      includedEmployees: 5,
      effectiveFrom: "2027-02-01",
      note: "n",
    });
    await api.planPrices.remove("x1");
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      "GET /api/v1/platform/billing/plan-prices?planId=p1&page=2&pageSize=50",
      "GET /api/v1/platform/billing/plan-prices/a%2Fb",
      "POST /api/v1/platform/billing/plan-prices",
      "PUT /api/v1/platform/billing/plan-prices/x1",
      "DELETE /api/v1/platform/billing/plan-prices/x1",
    ]);
  });

  it("calls the subscription endpoints, with dryRun as a query flag", async () => {
    const { api, calls } = setup();
    await api.subscriptions.list({ status: "past_due" });
    await api.subscriptions.get("t1");
    await api.subscriptions.set("t1", {
      planId: "p1",
      billingCycle: "annual",
      startDate: "2026-12-01",
      status: "active",
      discountPercent: 0,
      discountReason: "",
    });
    await api.subscriptions.markPastDue(true);
    await api.subscriptions.markPastDue(false);
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      "GET /api/v1/platform/billing/subscriptions?status=past_due",
      "GET /api/v1/platform/billing/tenants/t1/subscription",
      "PUT /api/v1/platform/billing/tenants/t1/subscription",
      "POST /api/v1/platform/billing/subscriptions/mark-past-due?dryRun=true",
      "POST /api/v1/platform/billing/subscriptions/mark-past-due?dryRun=false",
    ]);
  });

  it("lists invoices with every filter", async () => {
    const { api, calls } = setup();
    await api.invoices.list({
      tenantId: "t1",
      status: "overdue",
      from: "2026-01-01",
      to: "2026-12-31",
      search: "acme",
      page: 3,
      pageSize: 20,
    });
    expect(calls[0]?.url).toBe(
      "/api/v1/platform/billing/invoices?tenantId=t1&status=overdue&from=2026-01-01&to=2026-12-31&search=acme&page=3&pageSize=20",
    );
  });

  it("previews and creates generated invoices", async () => {
    const { api, calls } = setup();
    const input = { tenantId: "t1", periodStart: "2026-12-01" };
    await api.invoices.generate(input, true);
    await api.invoices.generate(input, false);
    await api.invoices.generateAll({}, true);
    await api.invoices.generateAll({ periodStart: "2026-12-01" }, false);
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      "POST /api/v1/platform/billing/invoices/generate?dryRun=true",
      "POST /api/v1/platform/billing/invoices/generate?dryRun=false",
      "POST /api/v1/platform/billing/invoices/generate-all?dryRun=true",
      "POST /api/v1/platform/billing/invoices/generate-all?dryRun=false",
    ]);
    expect(calls[0]?.body).toEqual(input);
  });

  it("runs the invoice state changes and payments", async () => {
    const { api, calls } = setup();
    await api.invoices.create({
      tenantId: "t1",
      notes: "",
      lines: [{ description: "Setup", quantity: 1, unitPrice: 100 }],
    });
    await api.invoices.update("i1", {
      notes: "x",
      lines: [{ description: "Discount", quantity: 1, unitPrice: -5 }],
    });
    await api.invoices.issue("i1");
    await api.invoices.void("i1", "wrong tenant");
    await api.invoices.recordPayment("i1", {
      amount: 500,
      paidAt: "2026-12-10T03:00:00Z",
      method: "bank_transfer",
      reference: "TRX1",
      note: "",
    });
    await api.invoices.reversePayment("pay/1", "bounced");
    expect(calls.map((c) => `${c.method} ${c.url}`)).toEqual([
      "POST /api/v1/platform/billing/invoices",
      "PUT /api/v1/platform/billing/invoices/i1",
      "POST /api/v1/platform/billing/invoices/i1/issue",
      "POST /api/v1/platform/billing/invoices/i1/void",
      "POST /api/v1/platform/billing/invoices/i1/payments",
      "POST /api/v1/platform/billing/payments/pay%2F1/reverse",
    ]);
    expect(calls[3]?.body).toEqual({ reason: "wrong tenant" });
    expect(calls[5]?.body).toEqual({ reason: "bounced" });
  });

  it("downloads the PDF and the filtered export as files", async () => {
    const { api, calls } = setup();
    const pdf = await api.invoices.pdf("i1");
    expect(pdf.filename).toBe("INV-2026-000001.pdf");
    expect(pdf.contentType).toBe("application/pdf");
    await api.invoices.export("xlsx", { status: "paid", search: "acme" });
    expect(calls[0]?.url).toBe("/api/v1/platform/billing/invoices/i1/pdf");
    expect(calls[1]?.url).toBe(
      "/api/v1/platform/billing/invoices/export?status=paid&search=acme&format=xlsx",
    );
  });
});

import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "../core/client";
import { createMemoryTokenStore } from "../core/token-store";
import { createPayrollApi } from "./payroll";

function setup() {
  const calls: { url: string; method: string; body?: string; form?: FormData }[] = [];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? init.body : undefined,
      form: init?.body instanceof FormData ? init.body : undefined,
    });
    if (String(url).includes("/pdf")) {
      return new Response("%PDF", {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="payslip-E001-2026-11.pdf"',
        },
      });
    }
    if (String(url).includes("/bank-file?")) {
      return new Response("a,b\n", {
        status: 200,
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": 'attachment; filename="bank-2026-11.csv"',
        },
      });
    }
    if (String(url).includes("/statutory-report")) {
      return new Response("a,b\n", {
        status: 200,
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": 'attachment; filename="statutory-2026-11.csv"',
        },
      });
    }
    if (String(url).includes("/export")) {
      return new Response("a,b\n", {
        status: 200,
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": 'attachment; filename="payroll-2026-11.csv"',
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
    refreshPath: "/auth/refresh",
    fetch: fetchMock as unknown as typeof fetch,
  });
  return { api: createPayrollApi(client), calls };
}

describe("payroll api paths", () => {
  it("reads and saves the settings", async () => {
    const { api, calls } = setup();
    await api.getSettings();
    await api.updateSettings({
      payDay: 25,
      workingDayBasis: "roster",
      fixedWorkingDays: 22,
      overtimeDivisor: 173,
      overtimeFirstHourPercent: 150,
      overtimeNextHourPercent: 200,
      deductUnpaidLeave: true,
      deductAbsent: true,
    });
    expect(calls[0]).toMatchObject({ method: "GET" });
    expect(calls[0]!.url).toMatch(/\/api\/v1\/payroll\/settings$/);
    expect(calls[1]).toMatchObject({ method: "PUT" });
    expect(JSON.parse(calls[1]!.body ?? "{}")).toMatchObject({ payDay: 25, deductAbsent: true });
  });

  it("manages components", async () => {
    const { api, calls } = setup();
    await api.listComponents({ kind: "earning", active: true, search: "meal", page: 2 });
    await api.createComponent({
      code: "MEAL",
      name: "Meal",
      kind: "earning",
      calc: "fixed",
      defaultAmount: 500000,
      defaultPercent: 0,
      taxable: true,
      active: true,
    });
    await api.removeComponent("c1");
    expect(calls[0]!.url).toContain(
      "/payroll/components?kind=earning&active=true&search=meal&page=2",
    );
    expect(calls[1]).toMatchObject({ method: "POST" });
    expect(calls[2]).toMatchObject({ method: "DELETE" });
    expect(calls[2]!.url).toContain("/payroll/components/c1");
  });

  it("reads salary with asOf and appends history", async () => {
    const { api, calls } = setup();
    await api.getSalary("e1", "2026-12-01");
    await api.getSalary("e1");
    await api.setSalary("e1", { baseSalary: 8000000, effectiveFrom: "2026-12-01", note: "raise" });
    expect(calls[0]!.url).toContain("/payroll/employees/e1/salary?asOf=2026-12-01");
    expect(calls[1]!.url).toMatch(/\/salary$/);
    expect(calls[2]).toMatchObject({ method: "PUT" });
  });

  it("nests pay items under the employee", async () => {
    const { api, calls } = setup();
    expect(await api.listPayItems("e1")).toEqual([]);
    await api.createPayItem("e1", { componentId: "c1", effectiveFrom: "2026-12-01" });
    await api.updatePayItem("e1", "p1", { amount: 1, effectiveFrom: "2026-12-01" });
    await api.removePayItem("e1", "p1");
    expect(
      calls.map(
        (c) => `${c.method} ${c.url.replace(/^https?:\/\/[^/]+/, "").replace("/api/v1", "")}`,
      ),
    ).toEqual([
      "GET /payroll/employees/e1/pay-items",
      "POST /payroll/employees/e1/pay-items",
      "PUT /payroll/employees/e1/pay-items/p1",
      "DELETE /payroll/employees/e1/pay-items/p1",
    ]);
  });

  it("drives the run lifecycle", async () => {
    const { api, calls } = setup();
    await api.createRun("2026-11");
    await api.listRuns({ status: "draft", year: 2026, page: 1, pageSize: 20 });
    await api.getRun("r1");
    await api.calculateRun("r1");
    await api.approveRun("r1");
    await api.lockRun("r1");
    await api.voidRun("r1", "wrong period");
    expect(
      calls.map(
        (c) => `${c.method} ${c.url.replace(/^https?:\/\/[^/]+/, "").replace("/api/v1", "")}`,
      ),
    ).toEqual([
      "POST /payroll/runs",
      "GET /payroll/runs?status=draft&year=2026&page=1&pageSize=20",
      "GET /payroll/runs/r1",
      "POST /payroll/runs/r1/calculate",
      "POST /payroll/runs/r1/approve",
      "POST /payroll/runs/r1/lock",
      "POST /payroll/runs/r1/void",
    ]);
    expect(JSON.parse(calls[0]!.body ?? "{}")).toEqual({ period: "2026-11" });
    expect(JSON.parse(calls[6]!.body ?? "{}")).toEqual({ reason: "wrong period" });
  });

  it("lists payslips and downloads the export", async () => {
    const { api, calls } = setup();
    await api.listPayslips("r1", { search: "bud", page: 3 });
    await api.getPayslip("r1", "s1");
    const file = await api.exportRun("r1", "xlsx");
    await api.exportRun("r1");
    expect(calls[0]!.url).toContain("/payroll/runs/r1/payslips?search=bud&page=3");
    expect(calls[1]!.url).toContain("/payroll/runs/r1/payslips/s1");
    expect(calls[2]!.url).toContain("/payroll/runs/r1/export?format=xlsx");
    expect(calls[3]!.url).toContain("format=csv");
    expect(file.filename).toBe("payroll-2026-11.csv");
  });

  it("downloads a payslip pdf", async () => {
    const { api, calls } = setup();
    const file = await api.downloadPayslipPdf("r1", "s 1");
    expect(calls[0]!.url).toContain("/payroll/runs/r1/payslips/s%201/pdf");
    expect(file.filename).toBe("payslip-E001-2026-11.pdf");
  });

  it("reads and saves the bank account of an employee", async () => {
    const { api, calls } = setup();
    await api.getBankAccount("e1");
    await api.setBankAccount("e1", {
      bankName: "BCA",
      bankCode: "014",
      accountNumber: "1234567890",
      accountHolder: "Budi Santoso",
    });
    expect(calls[0]).toMatchObject({ method: "GET" });
    expect(calls[0]!.url).toMatch(/\/payroll\/employees\/e1\/bank-account$/);
    expect(calls[1]).toMatchObject({ method: "PUT" });
    expect(JSON.parse(calls[1]!.body ?? "{}")).toMatchObject({
      bankName: "BCA",
      accountNumber: "1234567890",
    });
  });

  it("reads the bank file summary and downloads the csv", async () => {
    const { api, calls } = setup();
    await api.getBankFileSummary("r1");
    const file = await api.downloadBankFile("r1");
    expect(calls[0]!.url).toMatch(/\/payroll\/runs\/r1\/bank-file\/summary$/);
    expect(calls[1]!.url).toContain("/payroll/runs/r1/bank-file?format=csv");
    expect(file.filename).toBe("bank-2026-11.csv");
  });

  it("reads and writes the statutory rules", async () => {
    const { api, calls } = setup();
    await api.getStatutorySettings();
    await api.updateStatutorySettings({
      statutoryEnabled: true,
      jkkRatePercent: 0.24,
      includeEmployerBpjsAsTaxable: false,
      nonNpwpSurchargeEnabled: false,
    });
    await api.listStatutoryRates();
    await api.setStatutoryRate({
      program: "jht",
      effectiveFrom: "2026-01-01",
      employeePercent: 2,
      employerPercent: 3.7,
      wageCap: 0,
      note: "",
    });
    await api.listStatutoryBrackets();
    await api.listStatutoryPtkp();
    await api.getStatutoryTer("A");
    await api.confirmStatutory("checked");
    expect(
      calls.map(
        (c) => `${c.method} ${c.url.replace(/^https?:\/\/[^/]+/, "").replace("/api/v1", "")}`,
      ),
    ).toEqual([
      "GET /payroll/statutory/settings",
      "PUT /payroll/statutory/settings",
      "GET /payroll/statutory/rates",
      "PUT /payroll/statutory/rates",
      "GET /payroll/statutory/brackets",
      "GET /payroll/statutory/ptkp",
      "GET /payroll/statutory/ter?category=A",
      "POST /payroll/statutory/confirm",
    ]);
    expect(JSON.parse(calls[7]!.body ?? "{}")).toEqual({ note: "checked" });
  });

  it("imports TER tables as multipart with the dryRun flag", async () => {
    const { api, calls } = setup();
    const file = new Blob(["category,lowerBound,upperBound,ratePercent\n"], { type: "text/csv" });
    await api.importStatutoryTer({ effectiveFrom: "2026-01-01", file }, true);
    await api.importStatutoryTer({ effectiveFrom: "2026-01-01", file }, false);
    expect(calls[0]!.url).toContain("/payroll/statutory/ter/import?dryRun=true");
    expect(calls[1]!.url).toContain("/payroll/statutory/ter/import?dryRun=false");
    expect(calls[0]).toMatchObject({ method: "POST" });
    expect(calls[0]!.form?.get("effectiveFrom")).toBe("2026-01-01");
    expect(calls[0]!.form?.get("file")).toBeInstanceOf(Blob);
  });

  it("reads and saves a tax profile and downloads the statutory report", async () => {
    const { api, calls } = setup();
    await api.getTaxProfile("e1");
    await api.setTaxProfile("e1", {
      ptkpStatus: "K/1",
      taxNumber: "",
      taxEnabled: true,
      bpjsKesehatan: true,
      bpjsJht: true,
      bpjsJp: false,
    });
    const file = await api.downloadStatutoryReport("r1");
    expect(calls[0]!.url).toMatch(/\/payroll\/employees\/e1\/tax-profile$/);
    expect(calls[1]).toMatchObject({ method: "PUT" });
    expect(JSON.parse(calls[1]!.body ?? "{}")).toMatchObject({ ptkpStatus: "K/1", bpjsJp: false });
    expect(calls[2]!.url).toMatch(/\/payroll\/runs\/r1\/statutory-report$/);
    expect(file.filename).toBe("statutory-2026-11.csv");
  });
});

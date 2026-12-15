import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as CoreApi from "@hr/api/core";
import { hasPermission } from "@/lib/permissions";
import { I18nProvider } from "@hr/core/i18n";
import { formatMoney } from "@hr/core/format";
import { Money } from "./payroll-parts";
import { payslip } from "./test-utils";

let role: "tenant_admin" | "hr" | "manager" = "hr";
const saveDownloadMock = vi.fn();
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@hr/api/core", async (orig) => ({
  ...(await orig<typeof CoreApi>()),
  saveDownload: (...args: unknown[]) => saveDownloadMock(...args),
}));
vi.mock("@/components/auth-provider", () => ({
  useAuth: () => ({ can: (p: Parameters<typeof hasPermission>[1]) => hasPermission(role, p) }),
}));

import { PayslipBody, PayslipPdfButton } from "./payslip-sheet";

afterEach(cleanup);

describe("Money", () => {
  it("renders whole rupiah in the UI locale", () => {
    render(
      <I18nProvider>
        <Money value={8900000} />
      </I18nProvider>,
    );
    const text = document.body.textContent ?? "";
    expect(text).toBe(formatMoney(8900000, "en"));
    expect(text).not.toMatch(/[.,]\d{1,2}$/);
  });
});

describe("PayslipBody", () => {
  it("groups the lines into earnings and deductions and shows the facts", () => {
    render(
      <I18nProvider>
        <PayslipBody slip={payslip} />
      </I18nProvider>,
    );
    const earnings = screen.getByRole("region", { name: "Earnings" });
    expect(earnings.textContent).toContain("Base pay");
    expect(earnings.textContent).toContain("Meal allowance");
    expect(earnings.textContent).not.toContain("Unpaid leave");
    const deductions = screen.getByRole("region", { name: "Deductions" });
    expect(deductions.textContent).toContain("Unpaid leave");
    const facts = screen.getByRole("region", { name: "Calculation facts" });
    expect(facts.textContent).toContain("30 of 30");
    expect(facts.textContent).toContain("22 days");
    expect(facts.textContent).toContain("2h 30m");
  });

  it("flags a net that was raised to zero", () => {
    render(
      <I18nProvider>
        <PayslipBody slip={{ ...payslip, floored: true, net: 0, warnings: ["net_floored"] }} />
      </I18nProvider>,
    );
    expect(screen.getByText("Net raised to 0")).toBeTruthy();
    expect(screen.getByText("net_floored")).toBeTruthy();
  });
});

describe("PayslipPdfButton", () => {
  const fetchMock = vi.fn<typeof fetch>();
  const target = { id: "s1", employeeNumber: "E001", period: "2026-11" };
  beforeEach(() => {
    role = "hr";
    saveDownloadMock.mockReset();
    fetchMock.mockReset();
    fetchMock.mockImplementation(
      async () =>
        new Response("%PDF", { status: 200, headers: { "Content-Type": "application/pdf" } }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("downloads the payslip pdf", async () => {
    render(
      <I18nProvider>
        <PayslipPdfButton runId="r1" payslip={target} />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Download PDF" }));
    await waitFor(() => expect(saveDownloadMock).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/payroll\/runs\/r1\/payslips\/s1\/pdf$/);
    expect(saveDownloadMock.mock.calls[0]![1]).toBe("payslip-E001-2026-11.pdf");
  });

  it("is hidden without payroll.read", () => {
    role = "manager";
    render(
      <I18nProvider>
        <PayslipPdfButton runId="r1" payslip={target} />
      </I18nProvider>,
    );
    expect(screen.queryByRole("button", { name: "Download PDF" })).toBeNull();
  });
});

describe("PayslipBody statutory lines", () => {
  const withStatutory = {
    ...payslip,
    totalDeductions: 600000,
    employerCostTotal: 450000,
    lines: [
      ...payslip.lines,
      {
        code: "BPJS_KES_EMP",
        name: "BPJS Kesehatan (employee)",
        kind: "deduction" as const,
        source: "statutory",
        amount: 300000,
        taxable: false,
      },
    ],
    employerCosts: [
      {
        code: "BPJS_KES_ER",
        name: "BPJS Kesehatan (employer)",
        kind: "employer_cost" as const,
        source: "statutory",
        amount: 400000,
        taxable: false,
      },
      {
        code: "BPJS_JKK_ER",
        name: "BPJS JKK (employer)",
        kind: "employer_cost" as const,
        source: "statutory",
        amount: 50000,
        taxable: false,
      },
    ],
  };

  it("shows statutory deductions within Deductions and employer costs separately", () => {
    render(
      <I18nProvider>
        <PayslipBody slip={withStatutory} />
      </I18nProvider>,
    );
    const deductions = screen.getByRole("region", { name: "Deductions" });
    expect(deductions.textContent).toContain("BPJS Kesehatan (employee)");
    expect(deductions.textContent).not.toContain("(employer)");
    const employer = screen.getByRole("region", { name: "Employer contributions (not deducted)" });
    expect(employer.textContent).toContain("BPJS Kesehatan (employer)");
    expect(employer.textContent).toContain("BPJS JKK (employer)");
    expect(employer.textContent).toContain(formatMoney(450000, "en"));
  });

  it("omits the employer section when there are no employer costs", () => {
    render(
      <I18nProvider>
        <PayslipBody slip={payslip} />
      </I18nProvider>,
    );
    expect(
      screen.queryByRole("region", { name: "Employer contributions (not deducted)" }),
    ).toBeNull();
  });
});

import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import type { RunOutput, RunStatus } from "@hr/api/merchant";
import { hasPermission } from "@/lib/permissions";
import { envelope, payslip, run } from "@/components/payroll/test-utils";

let role: "tenant_admin" | "hr" = "hr";
let runStatus: RunStatus = "calculated";
let runOver: Partial<RunOutput> = {};
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "r1" }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/auth-provider", () => ({
  useAuth: () => ({ can: (p: Parameters<typeof hasPermission>[1]) => hasPermission(role, p) }),
}));
vi.mock("@/components/tenant-provider", () => ({
  useFormat: () => ({
    dateTime: (v: string | null | undefined) => v ?? "",
    date: (v: string) => v,
  }),
}));

import { RunDetailView } from "./run-detail-view";

const fetchMock = vi.fn<typeof fetch>();
const page = (items: unknown[]) => ({
  items,
  pagination: { page: 1, pageSize: 20, totalItems: items.length, totalPages: 1 },
});

function renderView() {
  return render(
    <I18nProvider>
      <RunDetailView />
    </I18nProvider>,
  );
}

describe("RunDetailView", () => {
  beforeEach(() => {
    role = "hr";
    runStatus = "calculated";
    runOver = {};
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/bank-file/summary"))
        return envelope({
          runId: "r1",
          period: "2026-11",
          includedCount: 11,
          total: 100000000,
          missing: [],
        });
      if (url.includes("/payslips/s1")) return envelope(payslip);
      if (url.includes("/payslips")) return envelope(page([payslip]));
      return envelope(
        run(runStatus, {
          warningCount: 1,
          warnings: [
            {
              employeeId: "e9",
              employeeNumber: "E009",
              employeeName: "Rina Putri",
              code: "no_salary",
              message: "No salary in force",
            },
          ],
          ...runOver,
        }),
      );
    });
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the totals, the stepper, the warnings and the payslips", async () => {
    renderView();
    expect(await screen.findByText("Pay run November 2026")).toBeTruthy();
    expect(screen.getByRole("list", { name: "Pay run progress" }).textContent).toContain("Locked");
    expect(screen.getByText("No salary in force")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Set the salary of Rina Putri" }).getAttribute("href"),
    ).toBe("/payroll/salaries/e9");
    expect(await screen.findByText("Budi Santoso")).toBeTruthy();
    // HR cannot approve: the button is hidden rather than disabled
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
  });

  it("shows Approve to the tenant admin", async () => {
    role = "tenant_admin";
    renderView();
    expect(await screen.findByRole("button", { name: "Approve" })).toBeTruthy();
  });

  it("opens the payslip of a row in a sheet", async () => {
    renderView();
    fireEvent.click(await screen.findByRole("button", { name: "View payslip of Budi Santoso" }));
    expect(await screen.findByText("Meal allowance")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Deductions" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Download PDF" })).toBeTruthy();
  });

  it("shows the bank transfer card to the admin on an approved run only", async () => {
    role = "tenant_admin";
    runStatus = "approved";
    renderView();
    expect(await screen.findByText("Bank transfer file")).toBeTruthy();
    expect(await screen.findByRole("button", { name: "Download CSV" })).toBeTruthy();
  });

  it("hides the bank transfer card from HR and on a calculated run", async () => {
    runStatus = "approved";
    renderView();
    await screen.findByText("Pay run November 2026");
    expect(screen.queryByText("Bank transfer file")).toBeNull();
    cleanup();
    role = "tenant_admin";
    runStatus = "calculated";
    renderView();
    await screen.findByText("Pay run November 2026");
    expect(screen.queryByText("Bank transfer file")).toBeNull();
  });

  it("offers a retry when the run cannot be loaded", async () => {
    fetchMock.mockImplementation(async () => envelope(null, 500));
    renderView();
    await waitFor(() => expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy());
  });

  describe("statutory", () => {
    const blocking = {
      employeeId: "",
      employeeNumber: "",
      employeeName: "",
      code: "rules_unconfirmed",
      message: "rules not confirmed",
    };
    const info = {
      employeeId: "e7",
      employeeNumber: "E007",
      employeeName: "Dewi Lestari",
      code: "tax_profile_missing",
      message: "no tax profile",
    };

    it("shows the employer cost card and the statutory applied badge", async () => {
      runOver = {
        statutoryApplied: true,
        employerCostTotal: 7000000,
        warnings: [],
        warningCount: 0,
      };
      renderView();
      expect(await screen.findByText("Statutory applied")).toBeTruthy();
      expect(screen.getByText("Employer cost")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Statutory report" })).toBeTruthy();
    });

    it("hides the card, badge and report for a run without statutory lines", async () => {
      runOver = { warnings: [], warningCount: 0 };
      renderView();
      await screen.findByText("Pay run November 2026");
      expect(screen.queryByText("Statutory applied")).toBeNull();
      expect(screen.queryByText("Employer cost")).toBeNull();
      expect(screen.queryByRole("button", { name: "Statutory report" })).toBeNull();
    });

    it("renders statutory warning codes as human text and links to the settings", async () => {
      runOver = { warnings: [blocking, info], warningCount: 2 };
      renderView();
      expect(
        await screen.findByText("Statutory rules have not been confirmed by a tenant admin yet."),
      ).toBeTruthy();
      expect(screen.getByText("Blocks approval")).toBeTruthy();
      expect(
        screen.getByText("No tax profile: PPh 21 and BPJS were not calculated for this employee."),
      ).toBeTruthy();
      expect(
        screen.getByRole("button", { name: "Open statutory settings" }).getAttribute("href"),
      ).toBe("/payroll/statutory");
      expect(
        screen
          .getByRole("button", { name: "Open the tax profile of Dewi Lestari" })
          .getAttribute("href"),
      ).toBe("/payroll/salaries/e7");
    });

    it("keeps Approve disabled with an explanation while a blocking warning exists", async () => {
      role = "tenant_admin";
      runOver = { warnings: [blocking], warningCount: 1 };
      renderView();
      const approve = (await screen.findByRole("button", { name: "Approve" })) as HTMLButtonElement;
      expect(approve.disabled).toBe(true);
      expect(approve.getAttribute("aria-describedby")).toBe("approve-blocked-hint");
      expect(document.getElementById("approve-blocked-hint")?.textContent).toContain(
        "cannot be approved yet",
      );
    });

    it("keeps Approve enabled when only informational warnings exist", async () => {
      role = "tenant_admin";
      runOver = { warnings: [info], warningCount: 1 };
      renderView();
      const approve = (await screen.findByRole("button", { name: "Approve" })) as HTMLButtonElement;
      expect(approve.disabled).toBe(false);
      expect(document.getElementById("approve-blocked-hint")).toBeNull();
    });
  });
});

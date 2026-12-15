import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StatutorySettingsOutput } from "@hr/api/merchant";
import { I18nProvider } from "@hr/core/i18n";
import { hasPermission } from "@/lib/permissions";
import { envelope } from "@/components/payroll/test-utils";

let role: "tenant_admin" | "hr" = "hr";
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/auth-provider", () => ({
  useAuth: () => ({ can: (p: Parameters<typeof hasPermission>[1]) => hasPermission(role, p) }),
}));
vi.mock("@/components/tenant-provider", () => ({
  useFormat: () => ({ dateTime: (v: string) => v, date: (v: string) => v }),
}));

import { StatutoryView } from "./statutory-view";

const fetchMock = vi.fn<typeof fetch>();

function settings(over: Partial<StatutorySettingsOutput> = {}): StatutorySettingsOutput {
  return {
    statutoryEnabled: true,
    jkkRatePercent: 0.24,
    jkkRiskClasses: [0.24, 0.54, 0.89, 1.27, 1.74],
    includeEmployerBpjsAsTaxable: false,
    nonNpwpSurchargeEnabled: false,
    nonNpwpSurchargePercent: 20,
    biayaJabatanPercent: 5,
    biayaJabatanMonthlyCap: 500000,
    umkFloor: null,
    needsVerification: true,
    confirmedBy: "",
    confirmedAt: null,
    rulesNeedVerification: true,
    disclaimer: "Not tax advice.",
    ...over,
  };
}

const rate = {
  id: "q1",
  program: "jht",
  effectiveFrom: "2026-01-01",
  employeePercent: 2,
  employerPercent: 3.7,
  wageCap: 0,
  note: "",
  needsVerification: true,
  confirmedBy: "",
  confirmedAt: null,
  inForce: true,
};

let current = settings();

function renderView() {
  render(
    <I18nProvider>
      <StatutoryView />
    </I18nProvider>,
  );
}

function openTab(name: string) {
  const tab = screen.getByRole("tab", { name });
  fireEvent.mouseDown(tab);
  fireEvent.click(tab);
}

describe("StatutoryView", () => {
  beforeEach(() => {
    role = "hr";
    current = settings();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("/statutory/confirm") && init?.method === "POST") {
        current = settings({
          rulesNeedVerification: false,
          confirmedBy: "Admin",
          confirmedAt: "2026-12-01T03:00:00Z",
        });
        return envelope({ confirmedBy: "Admin", confirmedAt: "x", ruleCount: 9, ruleVersions: [] });
      }
      if (url.includes("/statutory/settings")) return envelope(current);
      if (url.includes("/statutory/rates")) return envelope({ items: [rate], disclaimer: "d" });
      if (url.includes("/statutory/ter"))
        return envelope({ items: [], missingCategories: ["C"], disclaimer: "d" });
      return envelope({ items: [], disclaimer: "d" });
    });
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the not-tax-advice banner while rules need verification", async () => {
    renderView();
    expect(await screen.findByText(/NOT tax advice/)).toBeTruthy();
    expect(screen.getByText("The rules have never been confirmed.")).toBeTruthy();
  });

  it("hides the banner once everything is confirmed and shows who confirmed", async () => {
    current = settings({
      rulesNeedVerification: false,
      confirmedBy: "Admin",
      confirmedAt: "2026-12-01T03:00:00Z",
    });
    renderView();
    expect(
      await screen.findByText("Last confirmed by Admin on 2026-12-01T03:00:00Z."),
    ).toBeTruthy();
    expect(screen.queryByText(/NOT tax advice/)).toBeNull();
  });

  it("gives HR a read-only overview: no confirm button, switch disabled", async () => {
    renderView();
    await screen.findByText(/NOT tax advice/);
    expect(screen.queryByRole("button", { name: "Confirm rules are verified" })).toBeNull();
    const sw = screen.getByRole("switch");
    expect(sw.getAttribute("aria-disabled") === "true" || sw.hasAttribute("data-disabled")).toBe(
      true,
    );
    expect(screen.getByText(/Only a tenant admin can change or confirm/)).toBeTruthy();
  });

  it("lets the tenant admin confirm through a dialog", async () => {
    role = "tenant_admin";
    renderView();
    fireEvent.click(await screen.findByRole("button", { name: "Confirm rules are verified" }));
    expect(await screen.findByText("Confirm the statutory rules?")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Note (optional)"), { target: { value: "checked" } });
    const confirmButtons = screen.getAllByRole("button", { name: "Confirm rules are verified" });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]!);
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          (c) => String(c[0]).includes("/statutory/confirm") && c[1]?.method === "POST",
        ),
      ).toBe(true),
    );
    const call = fetchMock.mock.calls.find((c) => String(c[0]).includes("/statutory/confirm"))!;
    expect(JSON.parse(String(call[1]?.body))).toEqual({ note: "checked" });
    await waitFor(() => expect(screen.queryByText(/NOT tax advice/)).toBeNull());
    expect(await screen.findByText(/Last confirmed by Admin/)).toBeTruthy();
  });

  it("shows rate edit buttons to the admin only", async () => {
    renderView();
    await screen.findByText(/NOT tax advice/);
    openTab("BPJS rates");
    expect(await screen.findByText("BPJS JHT")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Edit the BPJS JHT rate/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add rate version" })).toBeNull();
    cleanup();
    role = "tenant_admin";
    renderView();
    await screen.findByText(/NOT tax advice/);
    openTab("BPJS rates");
    expect(await screen.findByRole("button", { name: /Edit the BPJS JHT rate/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add rate version" })).toBeTruthy();
  });

  it("highlights a TER category without a table and hides the import from HR", async () => {
    renderView();
    await screen.findByText(/NOT tax advice/);
    openTab("TER tables");
    expect(await screen.findByText(/No TER table is in force for category C/)).toBeTruthy();
    expect(screen.getByText(/Missing TER tables: C/)).toBeTruthy();
    expect(screen.queryByText("Import TER tables")).toBeNull();
    cleanup();
    role = "tenant_admin";
    renderView();
    await screen.findByText(/NOT tax advice/);
    openTab("TER tables");
    expect(await screen.findByText("Import TER tables")).toBeTruthy();
  });
});

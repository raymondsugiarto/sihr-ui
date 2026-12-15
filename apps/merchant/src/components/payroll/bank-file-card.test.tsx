import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as CoreApi from "@hr/api/core";
import type { RunStatus } from "@hr/api/merchant";
import { I18nProvider } from "@hr/core/i18n";
import { formatMoney } from "@hr/core/format";
import { hasPermission } from "@/lib/permissions";
import { envelope, run } from "./test-utils";

let role: "tenant_admin" | "hr" = "tenant_admin";
const saveDownloadMock = vi.fn();
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@hr/api/core", async (orig) => ({
  ...(await orig<typeof CoreApi>()),
  saveDownload: (...args: unknown[]) => saveDownloadMock(...args),
}));
vi.mock("@/components/auth-provider", () => ({
  useAuth: () => ({ can: (p: Parameters<typeof hasPermission>[1]) => hasPermission(role, p) }),
}));

import { BankFileCard } from "./bank-file-card";

const fetchMock = vi.fn<typeof fetch>();
const urls = () => fetchMock.mock.calls.map(([u]) => String(u));
const summary = {
  runId: "r1",
  period: "2026-11",
  includedCount: 10,
  total: 98000000,
  missing: [
    {
      employeeId: "e5",
      employeeNumber: "E005",
      employeeName: "Rina Putri",
      reason: "no_bank_account",
    },
    { employeeId: "e6", employeeNumber: "E006", employeeName: "Doni Aji", reason: "zero_net" },
  ],
};

function renderCard(status: RunStatus) {
  render(
    <I18nProvider>
      <BankFileCard run={run(status)} />
    </I18nProvider>,
  );
}

describe("BankFileCard", () => {
  beforeEach(() => {
    role = "tenant_admin";
    fetchMock.mockReset();
    saveDownloadMock.mockReset();
    fetchMock.mockImplementation(async (input) =>
      String(input).includes("/bank-file?")
        ? new Response("a,b\n", { status: 200, headers: { "Content-Type": "text/csv" } })
        : envelope(summary),
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the count, total, exclusions and links missing accounts to the salary page", async () => {
    renderCard("approved");
    expect(await screen.findByText("Bank transfer file")).toBeTruthy();
    await screen.findByText("No bank account");
    expect(document.body.textContent).toContain(formatMoney(98000000, "en"));
    expect(screen.getByText("10")).toBeTruthy();
    expect(screen.getByText("No bank account")).toBeTruthy();
    expect(screen.getByText("Net pay is 0")).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: "Set the bank account of Rina Putri" })
        .getAttribute("href"),
    ).toBe("/payroll/salaries/e5");
    // zero net has nothing to fix on the salary page
    expect(screen.queryByRole("button", { name: "Set the bank account of Doni Aji" })).toBeNull();
  });

  it("downloads the CSV", async () => {
    renderCard("locked");
    fireEvent.click(await screen.findByRole("button", { name: "Download CSV" }));
    await waitFor(() => expect(saveDownloadMock).toHaveBeenCalledTimes(1));
    expect(urls().some((u) => u.includes("/payroll/runs/r1/bank-file?format=csv"))).toBe(true);
  });

  it("is hidden for HR even on an approved run, without calling the server", () => {
    role = "hr";
    renderCard("approved");
    expect(screen.queryByText("Bank transfer file")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["draft", "calculated", "voided"] as const)("is hidden for a %s run", (status) => {
    renderCard(status);
    expect(screen.queryByText("Bank transfer file")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("offers a retry when the summary fails", async () => {
    fetchMock.mockImplementation(async () => envelope(null, 500));
    renderCard("approved");
    await waitFor(() => expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy());
  });
});

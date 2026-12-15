import * as React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { hasPermission } from "@/lib/permissions";
import { bankAccount, envelope } from "@/components/payroll/test-utils";

let role: "tenant_admin" | "hr" | "manager" = "hr";
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/auth-provider", () => ({
  useAuth: () => ({ can: (p: Parameters<typeof hasPermission>[1]) => hasPermission(role, p) }),
}));
vi.mock("@/components/tenant-provider", () => ({
  useFormat: () => ({ dateTime: (v: string) => v, date: (v: string) => v }),
}));

import { BankAccountSection } from "./bank-account-section";

const fetchMock = vi.fn<typeof fetch>();

function renderSection() {
  render(
    <I18nProvider>
      <BankAccountSection employeeId="e1" />
    </I18nProvider>,
  );
}

describe("BankAccountSection", () => {
  beforeEach(() => {
    role = "hr";
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => envelope(bankAccount()));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows only the masked number and offers editing to HR", async () => {
    renderSection();
    expect(await screen.findByText("******7890")).toBeTruthy();
    expect(document.body.textContent).not.toContain("1234567890");
    expect(screen.getByRole("button", { name: "Edit bank account" })).toBeTruthy();
  });

  it("shows the Not set state when nothing is configured", async () => {
    fetchMock.mockImplementation(async () =>
      envelope(
        bankAccount({
          configured: false,
          bankName: "",
          bankCode: "",
          accountNumber: "",
          accountNumberMasked: "",
          accountHolder: "",
          updatedAt: null,
        }),
      ),
    );
    renderSection();
    expect(await screen.findByText("Not set")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Set bank account" })).toBeTruthy();
  });

  it("hides the edit button without payroll.manage", async () => {
    role = "manager";
    renderSection();
    expect(await screen.findByText("******7890")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit bank account" })).toBeNull();
  });
});

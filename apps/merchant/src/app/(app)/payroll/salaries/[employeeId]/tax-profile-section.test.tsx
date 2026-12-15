import * as React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { hasPermission } from "@/lib/permissions";
import { envelope, taxProfile } from "@/components/payroll/test-utils";

let role: "tenant_admin" | "hr" = "hr";
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/auth-provider", () => ({
  useAuth: () => ({ can: (p: Parameters<typeof hasPermission>[1]) => hasPermission(role, p) }),
}));
vi.mock("@/components/tenant-provider", () => ({
  useFormat: () => ({ dateTime: (v: string) => v, date: (v: string) => v }),
}));

import { TaxProfileSection } from "./tax-profile-section";

const fetchMock = vi.fn<typeof fetch>();

function renderSection() {
  render(
    <I18nProvider>
      <TaxProfileSection employeeId="e1" />
    </I18nProvider>,
  );
}

describe("TaxProfileSection", () => {
  beforeEach(() => {
    role = "hr";
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () =>
      envelope(taxProfile({ taxNumber: "", taxNumberMasked: "************3456" })),
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the masked number and the read-only TER category, without an edit button for HR", async () => {
    renderSection();
    expect(await screen.findByText("************3456")).toBeTruthy();
    expect(screen.getByText("K/1")).toBeTruthy();
    expect(screen.getByText("B")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit tax profile" })).toBeNull();
  });

  it("offers editing to the tenant admin only", async () => {
    role = "tenant_admin";
    renderSection();
    expect(await screen.findByRole("button", { name: "Edit tax profile" })).toBeTruthy();
  });

  it("shows the Not set state and the set button to the admin", async () => {
    role = "tenant_admin";
    fetchMock.mockImplementation(async () =>
      envelope(
        taxProfile({
          configured: false,
          ptkpStatus: "",
          terCategory: "",
          taxNumber: "",
          taxNumberMasked: "",
          hasTaxNumber: false,
          updatedAt: null,
        }),
      ),
    );
    renderSection();
    expect(await screen.findByText("Not set")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Set tax profile" })).toBeTruthy();
  });
});

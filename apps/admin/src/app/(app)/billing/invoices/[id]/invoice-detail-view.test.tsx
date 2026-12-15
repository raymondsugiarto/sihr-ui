import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PlatformRole } from "@hr/api/platform";
import { I18nProvider } from "@hr/core/i18n";
import { authFor, envelope, invoice, payment } from "@/components/billing/test-utils";

let role: PlatformRole = "super_admin";
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "inv1" }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/auth-provider", () => ({ useAuth: () => authFor(role) }));
vi.mock("@/components/billing/tenant-select", () => ({ TenantSelect: () => null }));

import { InvoiceDetailView } from "./invoice-detail-view";

const fetchMock = vi.fn<typeof fetch>();
let current = invoice("paid", {
  amountPaid: 1110000,
  balance: 0,
  payments: [payment({ id: "pay1", amount: 1110000 })],
});

function renderView() {
  return render(
    <I18nProvider>
      <InvoiceDetailView />
    </I18nProvider>,
  );
}

describe("InvoiceDetailView", () => {
  beforeEach(() => {
    role = "super_admin";
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (_u, init) =>
      init?.method === "POST"
        ? envelope(invoice("issued", { payments: [payment({ reversed: true })] }))
        : envelope(current),
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the number, status, company, lines, totals and payments", async () => {
    renderView();
    expect(await screen.findByText("INV-2026-000001")).toBeTruthy();
    expect(screen.getAllByText("Paid").length).toBeGreaterThan(0);
    expect(screen.getByText("Acme Corp (ACME)")).toBeTruthy();
    expect(screen.getByText("Business plan, monthly")).toBeTruthy();
    expect(screen.getByText("TRX-1")).toBeTruthy();
  });

  it("shows Overdue instead of Issued for an overdue invoice", async () => {
    current = invoice("issued", { overdue: true });
    renderView();
    expect(await screen.findByText("Overdue")).toBeTruthy();
    expect(screen.queryByText("Issued")).toBeNull();
  });

  it("lets only a super admin reverse a payment, with a reason", async () => {
    current = invoice("paid", {
      amountPaid: 1110000,
      balance: 0,
      payments: [payment({ id: "pay1", amount: 1110000 })],
    });
    renderView();
    fireEvent.click(await screen.findByRole("button", { name: "Reverse" }));
    fireEvent.change(await screen.findByLabelText(/Reason/), { target: { value: "Bounced" } });
    fireEvent.click(screen.getByRole("button", { name: "Reverse payment" }));
    await waitFor(() =>
      expect(String(fetchMock.mock.calls.at(-1)![0])).toMatch(/\/payments\/pay1\/reverse$/),
    );
    expect(JSON.parse(String(fetchMock.mock.calls.at(-1)![1]?.body))).toEqual({
      reason: "Bounced",
    });
  });

  it("hides the reverse action from finance", async () => {
    role = "finance";
    renderView();
    await screen.findByText("INV-2026-000001");
    expect(screen.queryByRole("button", { name: "Reverse" })).toBeNull();
  });

  it("offers a retry when loading fails", async () => {
    fetchMock.mockImplementation(async () => envelope(null, 500));
    renderView();
    expect(await screen.findByRole("button", { name: /Try again/ })).toBeTruthy();
  });
});

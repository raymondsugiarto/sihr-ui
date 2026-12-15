import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { envelope, invoice, noPlan, page, plan, usage } from "@/components/billing/test-utils";

vi.mock("@/components/tenant-provider", () => ({
  useFormat: () => ({
    dateTime: (v: string | null | undefined) => v ?? "",
    date: (v: string | null | undefined) => v ?? "",
  }),
}));

import { BillingView } from "./billing-view";

const fetchMock = vi.fn<typeof fetch>();
let planData: unknown = plan;
let invoices: unknown[] = [];

function route(input: RequestInfo | URL) {
  const url = String(input).replace(/^https?:\/\/[^/]+/, "");
  if (url.startsWith("/api/v1/billing/plan")) return envelope(planData);
  if (url.startsWith("/api/v1/billing/usage")) return envelope(usage);
  if (url.startsWith("/api/v1/billing/invoices")) return envelope(page(invoices));
  return envelope(null, 404);
}

function renderView() {
  return render(
    <I18nProvider>
      <BillingView />
    </I18nProvider>,
  );
}

describe("BillingView", () => {
  beforeEach(() => {
    planData = plan;
    invoices = [
      invoice("issued", { overdue: true }),
      invoice("paid", { id: "inv2", number: "INV-2026-000002", balance: 0 }),
    ];
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input) => route(input));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the plan: name, cycle, price, discount, next invoice and features", async () => {
    renderView();
    expect(await screen.findByText("Business")).toBeTruthy();
    expect(screen.getByText("Monthly")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText(/1,500,000/)).toBeTruthy();
    expect(screen.getByText("10% discount applied")).toBeTruthy();
    expect(screen.getByText("2027-01-01")).toBeTruthy();
    expect(screen.getByText("payroll")).toBeTruthy();
  });

  it("shows employee usage with a progress bar, remaining slots and the estimated overage", async () => {
    renderView();
    expect(await screen.findByText("60 of 100 allowed")).toBeTruthy();
    const bar = screen.getByRole("progressbar", { name: /Employees used/ }) as HTMLProgressElement;
    expect(bar.value).toBe(60);
    expect(bar.max).toBe(100);
    expect(screen.getByText("Slots remaining").nextSibling?.textContent).toBe("40");
    expect(screen.getByText(/200,000/)).toBeTruthy();
  });

  it("lists invoices with status badges (overdue shown) and links to the detail", async () => {
    renderView();
    const link = await screen.findByRole("link", { name: "INV-2026-000001" });
    expect(link.getAttribute("href")).toBe("/billing/invoices/inv1");
    const table = within(screen.getByRole("table"));
    expect(table.getByText("Overdue")).toBeTruthy();
    expect(table.getByText("Paid")).toBeTruthy();
    expect(screen.queryByText("Draft")).toBeNull();
    expect(screen.queryByRole("option", { name: "Draft" })).toBeNull();
  });

  it("filters invoices by status through the API", async () => {
    renderView();
    await screen.findByRole("link", { name: "INV-2026-000001" });
    fireEvent.change(screen.getByLabelText("Invoice status"), { target: { value: "paid" } });
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([u]) => String(u).includes("/billing/invoices?status=paid")),
      ).toBe(true),
    );
  });

  it("shows the empty states when there is no subscription and no invoice", async () => {
    planData = noPlan;
    invoices = [];
    renderView();
    expect(await screen.findByText("No subscription yet")).toBeTruthy();
    expect(await screen.findByText("No invoices yet.")).toBeTruthy();
    expect(screen.queryByText("Employee usage")).toBeNull();
  });

  it("offers a retry when the plan cannot be loaded", async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).includes("/billing/plan") ? envelope(null, 500) : route(input),
    );
    renderView();
    const retry = await screen.findByRole("button", { name: /Try again/ });
    fetchMock.mockImplementation(async (input) => route(input));
    fireEvent.click(retry);
    expect(await screen.findByText("Business")).toBeTruthy();
  });

  it("offers a retry when the invoices cannot be loaded", async () => {
    fetchMock.mockImplementation(async (input) =>
      String(input).includes("/billing/invoices") ? envelope(null, 500) : route(input),
    );
    renderView();
    expect(await screen.findByText("Server said no")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Try again/ })).toBeTruthy();
  });
});

import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { VirtualAccountOutput } from "@hr/api/core";
import { I18nProvider } from "@hr/core/i18n";
import { catalog, envelope, invoice } from "./test-utils";

vi.mock("@/components/tenant-provider", () => ({
  useFormat: () => ({
    dateTime: (v: string | null | undefined) => v ?? "",
    date: (v: string | null | undefined) => v ?? "",
  }),
}));

import { PayInvoiceCard, payableOnline } from "./pay-invoice-card";
import { PlanPickerDialog } from "./plan-picker-dialog";

const va: VirtualAccountOutput = {
  id: "va1",
  bank: "mandiri",
  bankName: "Mandiri",
  virtualAccountNo: "8900112233445566",
  accountName: "Acme",
  amount: 600000,
  currency: "IDR",
  status: "pending",
  expiresAt: "2026-12-16T03:00:00Z",
  howToPayUrl: "https://sandbox.doku.com/how-to-pay/x",
  paidAt: null,
};

const fetchMock = vi.fn<typeof fetch>();
let catalogData: unknown = catalog;

function route(input: RequestInfo | URL, init?: RequestInit) {
  const url = String(input).replace(/^https?:\/\/[^/]+/, "");
  if (url.startsWith("/api/v1/billing/catalog")) return envelope(catalogData);
  if (url.startsWith("/api/v1/billing/checkout") && init?.method === "POST")
    return envelope({ invoice: invoice("issued"), payment: va });
  if (/\/api\/v1\/billing\/invoices\/[^/]+\/pay$/.test(url))
    return envelope({ invoice: invoice("issued"), payment: va });
  return envelope(null, 404);
}

function bodyOf(call: number): unknown {
  const init = fetchMock.mock.calls[call]?.[1];
  return JSON.parse(String(init?.body ?? "null"));
}

describe("PlanPickerDialog", () => {
  beforeEach(() => {
    catalogData = catalog;
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input, init) => route(input, init));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("buys the chosen plan, cycle and bank and shows the virtual account", async () => {
    const onCheckout = vi.fn();
    render(
      <I18nProvider>
        <PlanPickerDialog open onOpenChange={() => {}} onCheckout={onCheckout} />
      </I18nProvider>,
    );
    const basic = await screen.findByRole("radio", { name: /Basic/ });
    expect((screen.getByRole("radio", { name: /Gratis/ }) as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole("radio", { name: /Enterprise/ }) as HTMLInputElement).disabled).toBe(
      true,
    );
    expect(screen.getByText(/With 12 employees: .*420,000/)).toBeTruthy(); // Starter 350k + 2 x 35k
    fireEvent.click(basic);
    fireEvent.change(screen.getByLabelText(/Billing cycle/), { target: { value: "annual" } });
    fireEvent.change(screen.getByLabelText(/virtual account/), { target: { value: "mandiri" } });
    fireEvent.click(screen.getByRole("button", { name: "Create virtual account" }));

    expect(await screen.findByText("8900112233445566")).toBeTruthy();
    const call = fetchMock.mock.calls.findIndex(([u]) => String(u).includes("/billing/checkout"));
    expect(bodyOf(call)).toEqual({ planId: "plan-basic", billingCycle: "annual", bank: "mandiri" });
    expect(onCheckout).toHaveBeenCalledOnce();
    expect(screen.getByText("How to pay").closest("a")?.getAttribute("href")).toBe(va.howToPayUrl);
  });

  it("explains when online payment is off", async () => {
    catalogData = { ...catalog, onlinePayment: false };
    render(
      <I18nProvider>
        <PlanPickerDialog open onOpenChange={() => {}} onCheckout={() => {}} />
      </I18nProvider>,
    );
    expect(await screen.findByText(/Online payment is not available/)).toBeTruthy();
  });
});

describe("PayInvoiceCard", () => {
  beforeEach(() => {
    catalogData = catalog;
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input, init) => route(input, init));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("is offered for unpaid checkout and overage invoices only", () => {
    expect(payableOnline(invoice("issued", { purpose: "overage" }))).toBe(true);
    expect(payableOnline(invoice("issued", { purpose: "contract" }))).toBe(false);
    expect(payableOnline(invoice("issued", { purpose: "" }))).toBe(false);
    expect(payableOnline(invoice("paid", { purpose: "checkout", balance: 0 }))).toBe(false);
  });

  it("shows the open account, or opens one for the chosen bank", async () => {
    const { unmount } = render(
      <I18nProvider>
        <PayInvoiceCard invoice={invoice("issued", { purpose: "checkout", virtualAccount: va })} />
      </I18nProvider>,
    );
    expect(screen.getByText("8900112233445566")).toBeTruthy();
    unmount();

    render(
      <I18nProvider>
        <PayInvoiceCard invoice={invoice("issued", { purpose: "overage" })} />
      </I18nProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Get a virtual account" }));
    await waitFor(() => expect(screen.getByText("8900112233445566")).toBeTruthy());
    const call = fetchMock.mock.calls.findIndex(([u]) => /\/pay$/.test(String(u)));
    expect(bodyOf(call)).toEqual({ bank: "bca" });
  });

  it("tells the company to start over when a checkout expired", () => {
    render(
      <I18nProvider>
        <PayInvoiceCard invoice={invoice("expired", { purpose: "checkout" })} />
      </I18nProvider>,
    );
    expect(screen.getByText(/payment window of this invoice has closed/)).toBeTruthy();
  });
});

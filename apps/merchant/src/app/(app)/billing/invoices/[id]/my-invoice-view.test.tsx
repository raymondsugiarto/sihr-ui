import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as CoreApi from "@hr/api/core";
import { I18nProvider } from "@hr/core/i18n";
import { envelope, invoice, payment } from "@/components/billing/test-utils";

const saveDownloadMock = vi.fn();
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "inv1" }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@hr/api/core", async (orig) => ({
  ...(await orig<typeof CoreApi>()),
  saveDownload: (...args: unknown[]) => saveDownloadMock(...args),
}));
vi.mock("@/components/tenant-provider", () => ({
  useFormat: () => ({
    dateTime: (v: string | null | undefined) => v ?? "",
    date: (v: string | null | undefined) => v ?? "",
  }),
}));

import { MyInvoiceView } from "./my-invoice-view";

const fetchMock = vi.fn<typeof fetch>();

function renderView() {
  return render(
    <I18nProvider>
      <MyInvoiceView />
    </I18nProvider>,
  );
}

describe("MyInvoiceView", () => {
  beforeEach(() => {
    saveDownloadMock.mockReset();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith("/pdf")
        ? new Response("%PDF", { status: 200, headers: { "Content-Type": "application/pdf" } })
        : envelope(
            invoice("paid", {
              amountPaid: 1110000,
              balance: 0,
              payments: [payment({ amount: 1110000 })],
            }),
          ),
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows lines, totals and payments, and no staff-only columns or actions", async () => {
    renderView();
    expect(await screen.findByText("Invoice INV-2026-000001")).toBeTruthy();
    expect(screen.getByText("Business plan, monthly")).toBeTruthy();
    expect(screen.getByText("Subtotal")).toBeTruthy();
    expect(screen.getByText("Tax (11%)")).toBeTruthy();
    expect(screen.getByText("TRX-1")).toBeTruthy();
    expect(screen.queryByText("Recorded by")).toBeNull();
    expect(screen.queryByRole("button", { name: /Reverse|Issue|Void|Record/ })).toBeNull();
  });

  it("downloads the PDF through the authenticated client", async () => {
    renderView();
    fireEvent.click(await screen.findByRole("button", { name: "Download PDF" }));
    await waitFor(() => expect(saveDownloadMock).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls.at(-1)![0])).toMatch(
      /\/api\/v1\/billing\/invoices\/inv1\/pdf$/,
    );
  });

  it("shows not-found when the invoice does not exist (drafts and other tenants are 404)", async () => {
    fetchMock.mockImplementation(async () => envelope(null, 404));
    renderView();
    expect(await screen.findByText("Invoice not found")).toBeTruthy();
  });

  it("offers a retry on a server error", async () => {
    fetchMock.mockImplementation(async () => envelope(null, 500));
    renderView();
    expect(await screen.findByRole("button", { name: /Try again/ })).toBeTruthy();
  });
});

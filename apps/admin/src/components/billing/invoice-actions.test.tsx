import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InvoiceStatus } from "@hr/api/core";
import type { PlatformRole } from "@hr/api/platform";
import { I18nProvider } from "@hr/core/i18n";
import { authFor, envelope, invoice } from "./test-utils";

let role: PlatformRole = "finance";
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/auth-provider", () => ({ useAuth: () => authFor(role) }));
vi.mock("./tenant-select", () => ({ TenantSelect: () => null }));

import { InvoiceActions } from "./invoice-actions";

const fetchMock = vi.fn<typeof fetch>();

function renderActions(status: InvoiceStatus, over = {}, onChanged = vi.fn()) {
  render(
    <I18nProvider>
      <InvoiceActions invoice={invoice(status, over)} onChanged={onChanged} />
    </I18nProvider>,
  );
  return onChanged;
}

const buttons = () =>
  screen
    .queryAllByRole("button")
    .map((b) => b.textContent?.trim() ?? "")
    .filter(Boolean);

describe("InvoiceActions by status and role", () => {
  beforeEach(() => {
    role = "finance";
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => envelope(invoice("issued")));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("offers edit, issue, void and the PDF on a draft", () => {
    renderActions("draft");
    expect(buttons()).toEqual(["Edit draft", "Issue", "Void", "Download PDF"]);
  });

  it("offers payment, void and the PDF on an issued invoice without payments", () => {
    renderActions("issued");
    expect(buttons()).toEqual(["Record payment", "Mark paid", "Void", "Download PDF"]);
  });

  it("drops void once a payment exists, and payment once the balance is zero", () => {
    renderActions("issued", { amountPaid: 100, balance: 50 });
    expect(buttons()).toEqual(["Record payment", "Mark paid", "Download PDF"]);
    cleanup();
    renderActions("paid", { amountPaid: 1110000, balance: 0 });
    expect(buttons()).toEqual(["Unmark paid", "Download PDF"]);
  });

  it("offers only the PDF on a void invoice", () => {
    renderActions("void");
    expect(buttons()).toEqual(["Download PDF"]);
  });

  it("shows super admin the same actions (reversal lives on each payment row)", () => {
    role = "super_admin";
    renderActions("draft");
    expect(buttons()).toEqual(["Edit draft", "Issue", "Void", "Download PDF"]);
  });

  it("shows support nothing", () => {
    role = "support";
    renderActions("draft");
    expect(buttons()).toEqual([]);
  });

  it("explains that issuing locks and notifies, and only issues after confirmation", async () => {
    const onChanged = renderActions("draft");
    fireEvent.click(screen.getByRole("button", { name: "Issue" }));
    expect(await screen.findByText(/locks the invoice for editing and notifies/)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
    const confirm = screen.getAllByRole("button", { name: "Issue" }).at(-1)!;
    fireEvent.click(confirm);
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/invoices\/inv1\/issue$/);
    expect(fetchMock.mock.calls[0]![1]?.method).toBe("POST");
  });

  it("voids with a reason of at least three characters", async () => {
    const onChanged = renderActions("issued");
    fireEvent.click(screen.getByRole("button", { name: "Void" }));
    const confirm = await screen.findByRole("button", { name: "Void invoice" });
    fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: "ab" } });
    fireEvent.click(confirm);
    expect(await screen.findByText("Enter a reason of 3 to 500 characters.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: "Wrong company" } });
    fireEvent.click(confirm);
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({
      reason: "Wrong company",
    });
  });

  it("marks the whole balance paid on a date with a note", async () => {
    const onChanged = renderActions("issued");
    fireEvent.click(screen.getByRole("button", { name: "Mark paid" }));
    expect(await screen.findByText(/Records the whole balance of/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Paid date/), { target: { value: "2026-12-01" } });
    fireEvent.change(screen.getByLabelText(/Note/), { target: { value: "BCA transfer 8812" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Mark paid" }).at(-1)!);
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/invoices\/inv1\/mark-paid$/);
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({
      paidDate: "2026-12-01",
      method: "bank_transfer",
      reference: "",
      note: "BCA transfer 8812",
    });
  });

  it("unmarks a paid invoice with a reason", async () => {
    const onChanged = renderActions("paid", { amountPaid: 1110000, balance: 0 });
    fireEvent.click(screen.getByRole("button", { name: "Unmark paid" }));
    fireEvent.change(await screen.findByLabelText(/Reason/), {
      target: { value: "Transfer bounced" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Unmark paid" }).at(-1)!);
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/invoices\/inv1\/unmark-paid$/);
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({
      reason: "Transfer bounced",
    });
  });
});

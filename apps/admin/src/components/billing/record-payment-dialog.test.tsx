import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { envelope, invoice } from "./test-utils";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { RecordPaymentDialog } from "./record-payment-dialog";

const fetchMock = vi.fn<typeof fetch>();
const amount = () => screen.getByLabelText(/Amount/) as HTMLInputElement;
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Record payment" }));

function renderDialog(balance = 1110000) {
  const onSaved = vi.fn();
  render(
    <I18nProvider>
      <RecordPaymentDialog
        invoice={invoice("issued", { balance })}
        open
        onOpenChange={vi.fn()}
        onSaved={onSaved}
      />
    </I18nProvider>,
  );
  return onSaved;
}

describe("RecordPaymentDialog", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => envelope(invoice("paid")));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("defaults the amount to the balance and shows it as a hint", async () => {
    renderDialog(750000);
    await waitFor(() => expect(amount().value).toBe("750000"));
    expect(screen.getByText(/Outstanding balance/)).toBeTruthy();
  });

  it("refuses an amount above the balance without calling the server", async () => {
    renderDialog(1000);
    await waitFor(() => expect(amount().value).toBe("1000"));
    fireEvent.change(amount(), { target: { value: "1001" } });
    submit();
    expect(await screen.findByText(/cannot exceed the balance/)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuses zero and empty amounts", async () => {
    renderDialog(1000);
    await waitFor(() => expect(amount().value).toBe("1000"));
    fireEvent.change(amount(), { target: { value: "0" } });
    submit();
    expect(await screen.findByText("Enter a whole amount of at least 1.")).toBeTruthy();
    fireEvent.change(amount(), { target: { value: "" } });
    submit();
    expect(await screen.findByText("Enter a whole amount of at least 1.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("records a partial payment with the chosen method and an RFC 3339 instant", async () => {
    const onSaved = renderDialog(1000);
    await waitFor(() => expect(amount().value).toBe("1000"));
    fireEvent.change(amount(), { target: { value: "400" } });
    fireEvent.change(screen.getByLabelText(/Method/), { target: { value: "cash" } });
    fireEvent.change(screen.getByLabelText(/Reference/), { target: { value: "KWT-9" } });
    submit();
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/invoices\/inv1\/payments$/);
    const body = JSON.parse(String(fetchMock.mock.calls[0]![1]?.body));
    expect(body).toMatchObject({ amount: 400, method: "cash", reference: "KWT-9", note: "" });
    expect(body.paidAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it("shows a server rejection (422 above balance) in the form", async () => {
    fetchMock.mockImplementation(async () => envelope(null, 500));
    renderDialog(1000);
    await waitFor(() => expect(amount().value).toBe("1000"));
    submit();
    expect((await screen.findByRole("alert")).textContent).toBe("Server said no");
  });
});

import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { bankAccount, envelope, validationError } from "./test-utils";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { BankAccountDialog } from "./bank-account-dialog";

const fetchMock = vi.fn<typeof fetch>();

function renderDialog(account = bankAccount()) {
  const onSaved = vi.fn();
  render(
    <I18nProvider>
      <BankAccountDialog
        employeeId="e1"
        account={account}
        open
        onOpenChange={vi.fn()}
        onSaved={onSaved}
      />
    </I18nProvider>,
  );
  return onSaved;
}

const input = (label: RegExp) => screen.getByLabelText(label) as HTMLInputElement;
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));

describe("BankAccountDialog", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => envelope(bankAccount()));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("prefills the full account number", () => {
    renderDialog();
    expect(input(/Account number/).value).toBe("1234567890");
    expect(input(/Bank name/).value).toBe("BCA");
  });

  it("validates before calling the server", async () => {
    renderDialog(
      bankAccount({
        configured: false,
        bankName: "",
        bankCode: "",
        accountNumber: "",
        accountHolder: "",
      }),
    );
    save();
    expect(await screen.findByText("Bank name is required")).toBeTruthy();
    expect(screen.getByText("Account number is required")).toBeTruthy();
    expect(screen.getByText("Account holder name is required")).toBeTruthy();
    fireEvent.change(input(/Account number/), { target: { value: "12ab" } });
    save();
    expect(await screen.findByText("Digits only (spaces and hyphens are ignored)")).toBeTruthy();
    fireEvent.change(input(/Account number/), { target: { value: "1234" } });
    save();
    expect(await screen.findByText("Between 5 and 20 digits")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("strips spaces and hyphens and saves", async () => {
    const onSaved = renderDialog();
    fireEvent.change(input(/Account number/), { target: { value: "123-456 7890" } });
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0]![1]?.method).toBe("PUT");
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/payroll\/employees\/e1\/bank-account$/);
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({
      bankName: "BCA",
      bankCode: "014",
      accountNumber: "1234567890",
      accountHolder: "Budi Santoso",
    });
  });

  it("maps 422 field errors onto the fields", async () => {
    fetchMock.mockImplementation(async () =>
      validationError([{ field: "accountNumber", message: "must be 5-20 digits" }]),
    );
    const onSaved = renderDialog();
    save();
    expect(await screen.findByText("must be 5-20 digits")).toBeTruthy();
    expect(input(/Account number/).getAttribute("aria-invalid")).toBe("true");
    expect(onSaved).not.toHaveBeenCalled();
  });
});

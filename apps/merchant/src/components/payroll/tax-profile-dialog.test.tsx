import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { envelope, taxProfile } from "./test-utils";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { TaxProfileDialog } from "./tax-profile-dialog";

const fetchMock = vi.fn<typeof fetch>();

function renderDialog(profile = taxProfile()) {
  const onSaved = vi.fn();
  render(
    <I18nProvider>
      <TaxProfileDialog
        employeeId="e1"
        profile={profile}
        open
        onOpenChange={vi.fn()}
        onSaved={onSaved}
      />
    </I18nProvider>,
  );
  return onSaved;
}

const number = () => screen.getByLabelText(/Tax number/) as HTMLInputElement;
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));

describe("TaxProfileDialog", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => envelope(taxProfile()));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("prefills the profile", () => {
    renderDialog();
    expect(number().value).toBe("1234567890123456");
    expect((screen.getByLabelText(/PTKP status/) as HTMLSelectElement).value).toBe("K/1");
    expect(screen.getByRole("switch", { name: "BPJS JP" }).getAttribute("aria-checked")).toBe(
      "false",
    );
  });

  it("accepts digits only in the tax number", () => {
    renderDialog(taxProfile({ taxNumber: "" }));
    fireEvent.change(number(), { target: { value: "12ab-34 56" } });
    expect(number().value).toBe("123456");
  });

  it("rejects a tax number that is not 15 or 16 digits without calling the server", async () => {
    renderDialog(taxProfile({ taxNumber: "" }));
    fireEvent.change(number(), { target: { value: "12345" } });
    save();
    expect(await screen.findByText("15 or 16 digits")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("saves the profile with the enrolment switches", async () => {
    const onSaved = renderDialog();
    fireEvent.click(screen.getByRole("switch", { name: "BPJS JP" }));
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0]![1]?.method).toBe("PUT");
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/payroll\/employees\/e1\/tax-profile$/);
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({
      ptkpStatus: "K/1",
      taxNumber: "1234567890123456",
      taxEnabled: true,
      bpjsKesehatan: true,
      bpjsJht: true,
      bpjsJp: true,
    });
  });
});

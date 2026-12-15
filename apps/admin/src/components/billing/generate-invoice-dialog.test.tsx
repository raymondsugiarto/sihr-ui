import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { envelope, invoice } from "./test-utils";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("./tenant-select", () => ({
  TenantSelect: ({ onChange }: { onChange: (o: { value: string; label: string }) => void }) => (
    <button type="button" onClick={() => onChange({ value: "t1", label: "Acme Corp" })}>
      pick tenant
    </button>
  ),
}));

import { GenerateInvoiceDialog } from "./generate-invoice-dialog";

const fetchMock = vi.fn<typeof fetch>();
const calls = () =>
  fetchMock.mock.calls.map(
    ([u, init]) =>
      `${init?.method ?? "GET"} ${String(u)
        .replace(/^https?:\/\/[^/]+/, "")
        .replace("/api/v1/platform/billing", "")}`,
  );

function renderDialog() {
  const onCreated = vi.fn();
  const onOpenChange = vi.fn();
  render(
    <I18nProvider>
      <GenerateInvoiceDialog open onOpenChange={onOpenChange} onCreated={onCreated} />
    </I18nProvider>,
  );
  return { onCreated, onOpenChange };
}

const button = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;
const startInput = () => screen.getByLabelText(/Period start/) as HTMLInputElement;

describe("GenerateInvoiceDialog (mandatory dry run)", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => envelope(invoice("draft", { dryRun: true })));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("keeps Create disabled until a preview has been shown", async () => {
    renderDialog();
    expect(button("Create draft").disabled).toBe(true);
    expect(button(/Preview/).disabled).toBe(true); // no company yet
    fireEvent.click(button("pick tenant"));
    expect(button("Create draft").disabled).toBe(true);
    expect(button(/Preview/).disabled).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("previews with dryRun=true, shows lines and totals, then creates with dryRun=false", async () => {
    const { onCreated, onOpenChange } = renderDialog();
    fireEvent.change(startInput(), { target: { value: "2026-12-01" } });
    fireEvent.click(button("pick tenant"));
    fireEvent.click(button(/Preview/));

    expect(await screen.findByText("Business plan, monthly")).toBeTruthy();
    expect(screen.getByText(/Nothing is saved yet/)).toBeTruthy();
    expect(calls()).toEqual(["POST /invoices/generate?dryRun=true"]);
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({
      tenantId: "t1",
      periodStart: "2026-12-01",
    });
    expect(button("Create draft").disabled).toBe(false);

    fireEvent.click(button("Create draft"));
    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(calls()).toEqual([
      "POST /invoices/generate?dryRun=true",
      "POST /invoices/generate?dryRun=false",
    ]);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("discards the preview when an input changes, forcing a new dry run", async () => {
    renderDialog();
    fireEvent.change(startInput(), { target: { value: "2026-12-01" } });
    fireEvent.click(button("pick tenant"));
    fireEvent.click(button(/Preview/));
    await screen.findByText("Business plan, monthly");
    fireEvent.change(startInput(), { target: { value: "2027-01-01" } });
    expect(screen.queryByText("Business plan, monthly")).toBeNull();
    expect(button("Create draft").disabled).toBe(true);
  });

  it("shows the server error and stays open on a duplicate period (409)", async () => {
    const { onCreated } = renderDialog();
    fireEvent.change(startInput(), { target: { value: "2026-12-01" } });
    fireEvent.click(button("pick tenant"));
    fireEvent.click(button(/Preview/));
    await screen.findByText("Business plan, monthly");
    fetchMock.mockImplementation(async () => envelope(null, 409));
    fireEvent.click(button("Create draft"));
    expect((await screen.findByRole("alert")).textContent).toBe("Server said no");
    expect(onCreated).not.toHaveBeenCalled();
  });
});

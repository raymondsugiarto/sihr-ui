import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { envelope, run } from "./test-utils";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { CreateRunDialog } from "./create-run-dialog";

const fetchMock = vi.fn<typeof fetch>();

function renderDialog() {
  const onCreated = vi.fn();
  const onOpenChange = vi.fn();
  render(
    <I18nProvider>
      <CreateRunDialog open onOpenChange={onOpenChange} today="2026-12-14" onCreated={onCreated} />
    </I18nProvider>,
  );
  return { onCreated, onOpenChange };
}

const monthInput = () => screen.getByLabelText(/Month/) as HTMLInputElement;

describe("CreateRunDialog", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => envelope(run("draft", { period: "2026-11" })));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("defaults to the current month and caps the picker at it", () => {
    renderDialog();
    expect(monthInput().value).toBe("2026-12");
    expect(monthInput().max).toBe("2026-12");
  });

  it("refuses a future month without calling the server", async () => {
    renderDialog();
    fireEvent.change(monthInput(), { target: { value: "2027-01" } });
    fireEvent.click(screen.getByRole("button", { name: "Create pay run" }));
    expect(await screen.findByText("Future months cannot be paid yet.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates the run for a past month", async () => {
    const { onCreated } = renderDialog();
    fireEvent.change(monthInput(), { target: { value: "2026-11" } });
    fireEvent.click(screen.getByRole("button", { name: "Create pay run" }));
    await waitFor(() => expect(onCreated).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/payroll\/runs$/);
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({ period: "2026-11" });
  });

  it("shows the conflict message when the month already has a run", async () => {
    fetchMock.mockImplementation(async () =>
      envelope(null, 409, "a pay run for 2026-11 already exists"),
    );
    const { onCreated } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Create pay run" }));
    expect(await screen.findByText("a pay run for 2026-11 already exists")).toBeTruthy();
    expect(onCreated).not.toHaveBeenCalled();
  });
});

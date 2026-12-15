import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TerImportOutput } from "@hr/api/merchant";
import { I18nProvider } from "@hr/core/i18n";
import { envelope } from "@/components/payroll/test-utils";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { TerImport } from "./ter-import";

const fetchMock = vi.fn<typeof fetch>();

const valid: TerImportOutput = {
  dryRun: true,
  valid: true,
  imported: false,
  effectiveFrom: "2026-01-01",
  rowCount: 6,
  categories: [
    {
      category: "A",
      rowCount: 3,
      firstRatePercent: 0,
      lastRatePercent: 34,
      lastLowerBound: 1400000000,
      replaces: true,
    },
    {
      category: "B",
      rowCount: 3,
      firstRatePercent: 0,
      lastRatePercent: 34,
      lastLowerBound: 1400000000,
      replaces: false,
    },
  ],
  errors: [],
};
const invalid: TerImportOutput = {
  ...valid,
  valid: false,
  rowCount: 2,
  categories: [],
  errors: [
    { line: 4, field: "ratePercent", message: "must be between 0 and 100" },
    { line: 7, field: "category", message: "unknown category" },
  ],
};

let dryRunAnswer: TerImportOutput = valid;

function renderImport() {
  const onImported = vi.fn();
  render(
    <I18nProvider>
      <TerImport onImported={onImported} />
    </I18nProvider>,
  );
  return onImported;
}

function fill(date = "2026-01-01") {
  const file = new File(
    ["category,lowerBound,upperBound,ratePercent\nA,0,5400000,0\n"],
    "ter.csv",
    {
      type: "text/csv",
    },
  );
  fireEvent.change(screen.getByLabelText(/CSV file/), { target: { files: [file] } });
  fireEvent.change(screen.getByLabelText(/Effective from/), { target: { value: date } });
}

const previewBtn = () => screen.getByRole("button", { name: /Preview/ }) as HTMLButtonElement;
const urls = () => fetchMock.mock.calls.map((c) => String(c[0]));

describe("TerImport", () => {
  beforeEach(() => {
    dryRunAnswer = valid;
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input) =>
      String(input).includes("dryRun=true")
        ? envelope(dryRunAnswer)
        : envelope({ ...valid, dryRun: false, imported: true }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("cannot preview without a file and a 1st-of-month date", () => {
    renderImport();
    expect(previewBtn().disabled).toBe(true);
    fill("2026-01-15");
    expect(screen.getByText("Pick the 1st of a month.")).toBeTruthy();
    expect(previewBtn().disabled).toBe(true);
    fill("2026-01-01");
    expect(previewBtn().disabled).toBe(false);
  });

  it("makes the dry-run mandatory: no import button before a valid preview", async () => {
    renderImport();
    fill();
    expect(screen.queryByRole("button", { name: "Confirm import" })).toBeNull();
    fireEvent.click(previewBtn());
    expect(await screen.findByText("The file is valid: 6 rows.")).toBeTruthy();
    expect(urls()).toHaveLength(1);
    expect(urls()[0]).toContain("/payroll/statutory/ter/import?dryRun=true");
    expect(screen.getByText("Replaces existing table")).toBeTruthy();
    expect(screen.getByText("New version")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Confirm import" })).toBeTruthy();
  });

  it("lists the validation errors with line numbers and offers no import", async () => {
    dryRunAnswer = invalid;
    renderImport();
    fill();
    fireEvent.click(previewBtn());
    expect(await screen.findByText(/The file has errors/)).toBeTruthy();
    expect(screen.getByText("Errors (2)")).toBeTruthy();
    expect(screen.getByText("Line 4")).toBeTruthy();
    expect(screen.getByText(/must be between 0 and 100/)).toBeTruthy();
    expect(screen.getByText("Line 7")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Confirm import" })).toBeNull();
  });

  it("imports for real only after the preview and then resets", async () => {
    const onImported = renderImport();
    fill();
    fireEvent.click(previewBtn());
    fireEvent.click(await screen.findByRole("button", { name: "Confirm import" }));
    await waitFor(() => expect(onImported).toHaveBeenCalledTimes(1));
    expect(urls()[1]).toContain("dryRun=false");
    const body = fetchMock.mock.calls[1]![1]?.body as FormData;
    expect(body.get("effectiveFrom")).toBe("2026-01-01");
    expect(body.get("file")).toBeInstanceOf(Blob);
    expect(screen.queryByRole("button", { name: "Confirm import" })).toBeNull();
    expect(previewBtn().disabled).toBe(true);
  });

  it("throws the preview away when the date changes", async () => {
    renderImport();
    fill();
    fireEvent.click(previewBtn());
    await screen.findByRole("button", { name: "Confirm import" });
    fireEvent.change(screen.getByLabelText(/Effective from/), { target: { value: "2026-02-01" } });
    expect(screen.queryByRole("button", { name: "Confirm import" })).toBeNull();
  });
});

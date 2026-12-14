import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as CoreApi from "@hr/api/core";
import { I18nProvider } from "@hr/core/i18n";
import {
  envelope,
  fakeFormat,
  headcountFixture,
  saveDownloadMock,
} from "@/components/reports/test-utils";

type CoreModule = typeof CoreApi;

vi.mock("@/components/tenant-provider", () => ({ useFormat: () => fakeFormat }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@hr/api/core", async (orig) => ({
  ...(await orig<CoreModule>()),
  saveDownload: (...args: unknown[]) => saveDownloadMock(...args),
}));

import { HeadcountReportView } from "./headcount-report-view";

const fetchMock = vi.fn<typeof fetch>();
const urls = () => fetchMock.mock.calls.map(([u]) => String(u));

function renderView() {
  return render(
    <I18nProvider>
      <HeadcountReportView />
    </I18nProvider>,
  );
}

describe("HeadcountReportView", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    saveDownloadMock.mockReset();
    fetchMock.mockImplementation(async (input) =>
      String(input).includes("/export")
        ? new Response("a", { status: 200, headers: { "Content-Type": "text/csv" } })
        : envelope(headcountFixture),
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the total, breakdowns and joiners", async () => {
    renderView();
    expect(await screen.findByText("Employees as of 2026-12-14")).toBeTruthy();
    expect(urls()[0]).toContain("/reports/headcount?asOf=2026-12-14");
    expect(screen.getByText("By department")).toBeTruthy();
    expect(screen.getByText("Operator")).toBeTruthy();
    expect(screen.getByText("Rina Putri")).toBeTruthy();
    expect(screen.getByText("Nobody left in this period.")).toBeTruthy();
  });

  it("refetches for another date and exports it", async () => {
    renderView();
    await screen.findByText("Rina Putri");
    fireEvent.change(screen.getByLabelText("As of"), { target: { value: "2026-11-30" } });
    await waitFor(() => expect(urls().some((u) => u.includes("asOf=2026-11-30"))).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Export Excel" }));
    await waitFor(() => expect(saveDownloadMock).toHaveBeenCalledTimes(1));
    expect(urls().find((u) => u.includes("/export"))).toContain(
      "/reports/headcount/export?asOf=2026-11-30&format=xlsx",
    );
  });

  it("shows the error state", async () => {
    fetchMock.mockImplementation(async () => envelope({}, 500));
    renderView();
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });
});

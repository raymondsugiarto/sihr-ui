import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as CoreApi from "@hr/api/core";
import { I18nProvider } from "@hr/core/i18n";
import {
  envelope,
  fakeFormat,
  leaveFixture,
  lookupResponse,
  saveDownloadMock,
} from "@/components/reports/test-utils";

type CoreModule = typeof CoreApi;

vi.mock("@/components/tenant-provider", () => ({ useFormat: () => fakeFormat }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@hr/api/core", async (orig) => ({
  ...(await orig<CoreModule>()),
  saveDownload: (...args: unknown[]) => saveDownloadMock(...args),
}));

import { LeaveReportView } from "./leave-report-view";

const fetchMock = vi.fn<typeof fetch>();
const reportUrls = () =>
  fetchMock.mock.calls.map(([u]) => String(u)).filter((u) => u.includes("/reports/"));

function renderView() {
  return render(
    <I18nProvider>
      <LeaveReportView />
    </I18nProvider>,
  );
}

describe("LeaveReportView", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    saveDownloadMock.mockReset();
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      const lookup = lookupResponse(url);
      if (lookup) return lookup;
      if (url.includes("/export"))
        return new Response("a,b", {
          status: 200,
          headers: { "Content-Type": "text/csv" },
        });
      return envelope(leaveFixture);
    });
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows rows and the totals row", async () => {
    renderView();
    expect(await screen.findByText("Budi Santoso")).toBeTruthy();
    expect(screen.getAllByText("Annual leave").length).toBeGreaterThan(0);
    expect(screen.getByText("Total (1 rows)")).toBeTruthy();
    expect(reportUrls()[0]).toContain("/reports/leave-summary?from=2026-12-01&to=2026-12-31");
    expect(screen.getAllByText("3.5").length).toBe(2);
  });

  it("filters by leave type and allows up to 366 days", async () => {
    renderView();
    await screen.findByText("Budi Santoso");
    fireEvent.change(await screen.findByLabelText("Leave type"), { target: { value: "lt1" } });
    await waitFor(() => expect(reportUrls().some((u) => u.includes("leaveTypeId=lt1"))).toBe(true));
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-01-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-12-31" } });
    await waitFor(() =>
      expect(reportUrls().some((u) => u.includes("from=2026-01-01&to=2026-12-31"))).toBe(true),
    );
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2025-12-01" } });
    expect(await screen.findByText("The range can be at most 366 days.")).toBeTruthy();
  });

  it("exports with the filters and format", async () => {
    renderView();
    await screen.findByText("Budi Santoso");
    fireEvent.change(await screen.findByLabelText("Leave type"), { target: { value: "lt1" } });
    await waitFor(() => expect(reportUrls().some((u) => u.includes("leaveTypeId=lt1"))).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    await waitFor(() => expect(saveDownloadMock).toHaveBeenCalledTimes(1));
    const exportUrl = reportUrls().find((u) => u.includes("/export")) ?? "";
    expect(exportUrl).toContain("/reports/leave-summary/export?");
    expect(exportUrl).toContain("leaveTypeId=lt1&format=csv");
  });

  it("shows the empty state", async () => {
    fetchMock.mockImplementation(
      async (input) => lookupResponse(String(input)) ?? envelope({ ...leaveFixture, items: [] }),
    );
    renderView();
    expect(await screen.findByText("No data for these filters.")).toBeTruthy();
  });
});

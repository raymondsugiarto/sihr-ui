import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as CoreApi from "@hr/api/core";
import { I18nProvider } from "@hr/core/i18n";
import {
  attendanceFixture,
  envelope,
  fakeFormat,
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

import { AttendanceReportView } from "./attendance-report-view";

const fetchMock = vi.fn<typeof fetch>();
const reportUrls = () =>
  fetchMock.mock.calls.map(([u]) => String(u)).filter((u) => u.includes("/reports/"));

function renderView() {
  return render(
    <I18nProvider>
      <AttendanceReportView />
    </I18nProvider>,
  );
}

describe("AttendanceReportView", () => {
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
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": 'attachment; filename="x.csv"',
          },
        });
      return envelope(attendanceFixture);
    });
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("loads the current month and shows rows with a totals row", async () => {
    renderView();
    expect(await screen.findByText("Budi Santoso")).toBeTruthy();
    expect(reportUrls()[0]).toContain("from=2026-12-01&to=2026-12-31&page=1&pageSize=50");
    expect(screen.getByText("Total (120 employees)")).toBeTruthy();
    expect(screen.getByText("1,200")).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Late (min)" }).getAttribute("scope")).toBe(
      "col",
    );
  });

  it("changes the request when filters change and resets to page 1", async () => {
    renderView();
    await screen.findByText("Budi Santoso");
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    await waitFor(() => expect(reportUrls().some((u) => u.includes("page=2"))).toBe(true));
    await screen.findByText("Budi Santoso");
    fireEvent.change(await screen.findByLabelText("Department"), { target: { value: "d1" } });
    await waitFor(() =>
      expect(reportUrls().some((u) => u.includes("departmentId=d1") && u.includes("page=1"))).toBe(
        true,
      ),
    );
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-12-15" } });
    await waitFor(() => expect(reportUrls().some((u) => u.includes("to=2026-12-15"))).toBe(true));
  });

  it("rejects a range over 62 days without calling the server", async () => {
    renderView();
    await screen.findByText("Budi Santoso");
    const before = reportUrls().length;
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-10-01" } });
    expect(await screen.findByText("The range can be at most 62 days.")).toBeTruthy();
    expect(reportUrls()).toHaveLength(before);
    expect((screen.getByRole("button", { name: "Export CSV" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2027-01-05" } });
    expect(
      await screen.findByText("The start date must be on or before the end date."),
    ).toBeTruthy();
  });

  it("exports CSV and Excel with the current filters", async () => {
    renderView();
    await screen.findByText("Budi Santoso");
    fireEvent.change(await screen.findByLabelText("Department"), { target: { value: "d1" } });
    await waitFor(() => expect(reportUrls().some((u) => u.includes("departmentId=d1"))).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Export Excel" }));
    await waitFor(() => expect(saveDownloadMock).toHaveBeenCalledTimes(1));
    const exportUrl = reportUrls().find((u) => u.includes("/export")) ?? "";
    expect(exportUrl).toContain("/reports/attendance-summary/export?");
    expect(exportUrl).toContain("from=2026-12-01&to=2026-12-31&departmentId=d1&format=xlsx");
    expect(exportUrl).not.toContain("page=");
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    await waitFor(() => expect(saveDownloadMock).toHaveBeenCalledTimes(2));
    expect(reportUrls().filter((u) => u.includes("format=csv"))).toHaveLength(1);
  });

  it("shows empty and error states", async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      return lookupResponse(url) ?? envelope({ ...attendanceFixture, items: [] });
    });
    renderView();
    expect(await screen.findByText("No data for these filters.")).toBeTruthy();
    cleanup();
    fetchMock.mockImplementation(
      async (input) => lookupResponse(String(input)) ?? envelope({}, 500),
    );
    renderView();
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });
});

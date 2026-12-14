import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { dashboardFixture, envelope, fakeFormat } from "@/components/reports/test-utils";

vi.mock("@/components/tenant-provider", () => ({
  useFormat: () => fakeFormat,
  useTenant: () => ({ company: { name: "Acme" } }),
}));
vi.mock("@/components/auth-provider", () => ({
  useAuth: () => ({ user: { fullName: "Hana", role: "hr" }, can: () => true }),
}));

import { DashboardView } from "./dashboard-view";

const fetchMock = vi.fn<typeof fetch>();
const urls = () => fetchMock.mock.calls.map(([u]) => String(u));

function renderView() {
  return render(
    <I18nProvider>
      <DashboardView />
    </I18nProvider>,
  );
}

describe("DashboardView", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => envelope(dashboardFixture));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders every section from a single /reports/dashboard call", async () => {
    renderView();
    expect(await screen.findByText("Budi Santoso")).toBeTruthy();
    expect(urls()).toHaveLength(1);
    expect(urls()[0]).toContain("/reports/dashboard");
    // stat cards
    expect(screen.getByText("52")).toBeTruthy();
    expect(screen.getByText("40")).toBeTruthy();
    // pending approvals link to the unified inbox
    const link = screen.getByRole("link", { name: "Open: Pending approvals" });
    expect(link.getAttribute("href")).toBe("/approvals");
    // late, leave, overtime, headcount by department
    expect(screen.getByText("12 min late")).toBeTruthy();
    expect(screen.getByText("Siti Aminah")).toBeTruthy();
    expect(screen.getByText("Andi Wijaya")).toBeTruthy();
    expect(screen.getByText("Operations")).toBeTruthy();
    expect(screen.getByText("Finance")).toBeTruthy();
  });

  it("refetches with the picked date", async () => {
    renderView();
    await screen.findByText("Budi Santoso");
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-12-10" } });
    await waitFor(() => expect(urls().some((u) => u.includes("date=2026-12-10"))).toBe(true));
  });

  it("shows a per-section empty state", async () => {
    fetchMock.mockImplementation(async () =>
      envelope({
        ...dashboardFixture,
        late: [],
        leave: { count: 0, items: [] },
        overtime: { ...dashboardFixture.overtime, top: [] },
        headcount: { ...dashboardFixture.headcount, byDepartment: [] },
      }),
    );
    renderView();
    expect(await screen.findByText("Nobody is late today.")).toBeTruthy();
    expect(screen.getByText("Nobody is on approved leave today.")).toBeTruthy();
    expect(screen.getByText("No approved overtime this month.")).toBeTruthy();
    expect(screen.getByText("No employees yet.")).toBeTruthy();
  });

  it("shows the error state and retries", async () => {
    fetchMock.mockImplementation(async () => envelope({}, 500));
    renderView();
    const retry = await screen.findByRole("button", { name: "Try again" });
    fetchMock.mockImplementation(async () => envelope(dashboardFixture));
    fireEvent.click(retry);
    expect(await screen.findByText("Budi Santoso")).toBeTruthy();
    expect(urls().length).toBeGreaterThanOrEqual(2);
  });
});

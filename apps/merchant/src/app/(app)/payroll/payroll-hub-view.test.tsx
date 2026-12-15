import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { hasPermission } from "@/lib/permissions";
import { envelope, run } from "@/components/payroll/test-utils";

let role: "tenant_admin" | "hr" = "hr";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/auth-provider", () => ({
  useAuth: () => ({ can: (p: Parameters<typeof hasPermission>[1]) => hasPermission(role, p) }),
}));
vi.mock("@/components/tenant-provider", () => ({
  useFormat: () => ({ today: () => "2026-12-14" }),
}));

import { PayrollHubView } from "./payroll-hub-view";

const fetchMock = vi.fn<typeof fetch>();
const urls = () => fetchMock.mock.calls.map(([u]) => String(u));
const list = (items: unknown[]) => ({
  items,
  pagination: { page: 1, pageSize: 20, totalItems: items.length, totalPages: 1 },
});

function renderView() {
  return render(
    <I18nProvider>
      <PayrollHubView />
    </I18nProvider>,
  );
}

describe("PayrollHubView", () => {
  beforeEach(() => {
    role = "hr";
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () =>
      envelope(
        list([
          run("calculated", { warningCount: 2 }),
          run("locked", { id: "r2", period: "2026-10" }),
        ]),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("links to the setup pages and lists pay runs with money and status", async () => {
    renderView();
    expect(await screen.findByRole("link", { name: "Open pay run November 2026" })).toBeTruthy();
    const hrefs = screen.getAllByRole("link").map((l) => l.getAttribute("href"));
    expect(hrefs).toContain("/payroll/salaries");
    expect(hrefs).toContain("/payroll/components");
    expect(hrefs).toContain("/payroll/settings");
    expect(hrefs).toContain("/payroll/runs/r2");
    expect(document.body.textContent).toContain("IDR");
    expect(screen.getAllByText("Locked").length).toBeGreaterThan(0);
  });

  it("filters by status and year", async () => {
    renderView();
    await screen.findByRole("link", { name: "Open pay run November 2026" });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "locked" } });
    fireEvent.change(screen.getByLabelText("Year"), { target: { value: "2026" } });
    await vi.waitFor(() =>
      expect(urls().some((u) => u.includes("status=locked") && u.includes("year=2026"))).toBe(true),
    );
  });

  it("opens the new pay run dialog", async () => {
    renderView();
    fireEvent.click(await screen.findByRole("button", { name: "New pay run" }));
    expect(await screen.findByText(/Only the current or a past month/)).toBeTruthy();
  });

  it("shows an empty state and a retry on failure", async () => {
    fetchMock.mockImplementation(async () => envelope(list([])));
    renderView();
    expect(await screen.findByText("No pay runs yet.")).toBeTruthy();
    cleanup();
    fetchMock.mockImplementation(async () => envelope(null, 500));
    renderView();
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });
});

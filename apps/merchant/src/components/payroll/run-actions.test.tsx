import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RunStatus } from "@hr/api/merchant";
import { I18nProvider } from "@hr/core/i18n";
import { hasPermission } from "@/lib/permissions";
import { envelope, run } from "./test-utils";

let role: "tenant_admin" | "hr" = "hr";
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/auth-provider", () => ({
  useAuth: () => ({ can: (p: Parameters<typeof hasPermission>[1]) => hasPermission(role, p) }),
}));

import { RunActions } from "./run-actions";

const fetchMock = vi.fn<typeof fetch>();
const calls = () =>
  fetchMock.mock.calls.map(
    ([u, init]) =>
      `${init?.method ?? "GET"} ${String(u)
        .replace(/^https?:\/\/[^/]+/, "")
        .replace("/api/v1", "")}`,
  );

function renderActions(status: RunStatus, onChanged = vi.fn()) {
  render(
    <I18nProvider>
      <RunActions run={run(status)} onChanged={onChanged} />
    </I18nProvider>,
  );
  return onChanged;
}

const buttons = () =>
  screen
    .queryAllByRole("button")
    .map((b) => b.textContent?.trim() ?? "")
    .filter(Boolean);

describe("RunActions", () => {
  beforeEach(() => {
    role = "hr";
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => envelope(run("calculated")));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("offers the actions each status allows to HR", () => {
    renderActions("draft");
    expect(buttons()).toEqual(["Calculate", "Void"]);
    cleanup();
    renderActions("calculated");
    expect(buttons()).toEqual(["Recalculate", "Void", "Export CSV", "Export Excel"]);
    cleanup();
    renderActions("approved");
    expect(buttons()).toEqual(["Export CSV", "Export Excel"]);
    cleanup();
    renderActions("locked");
    expect(buttons()).toEqual(["Export CSV", "Export Excel"]);
    cleanup();
    renderActions("voided");
    expect(buttons()).not.toContain("Void");
    expect(buttons()).not.toContain("Calculate");
  });

  it("adds approve, lock and void-approved for the tenant admin", () => {
    role = "tenant_admin";
    renderActions("calculated");
    expect(buttons()).toEqual(["Recalculate", "Approve", "Void", "Export CSV", "Export Excel"]);
    cleanup();
    renderActions("approved");
    expect(buttons()).toEqual(["Lock", "Void", "Export CSV", "Export Excel"]);
    cleanup();
    renderActions("locked");
    expect(buttons()).toEqual(["Export CSV", "Export Excel"]);
  });

  it("calculates straight away and reports the returned run", async () => {
    const onChanged = renderActions("draft");
    fireEvent.click(screen.getByRole("button", { name: "Calculate" }));
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(calls()).toEqual(["POST /payroll/runs/r1/calculate"]);
  });

  it("asks before approving and says it cannot be undone", async () => {
    role = "tenant_admin";
    const onChanged = renderActions("calculated");
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(await screen.findByText("Approve this pay run?")).toBeTruthy();
    expect(screen.getByText(/This cannot be undone/)).toBeTruthy();
    expect(calls()).toEqual([]);
    const confirm = screen.getAllByRole("button", { name: "Approve" }).at(-1)!;
    fireEvent.click(confirm);
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(calls()).toEqual(["POST /payroll/runs/r1/approve"]);
  });

  it("warns that locking is final before it locks", async () => {
    role = "tenant_admin";
    renderActions("approved");
    fireEvent.click(screen.getByRole("button", { name: "Lock" }));
    expect(await screen.findByText("Lock this pay run?")).toBeTruthy();
    expect(screen.getByText(/Locking .* is final/)).toBeTruthy();
    expect(calls()).toEqual([]);
    fireEvent.click(screen.getAllByRole("button", { name: "Lock" }).at(-1)!);
    await waitFor(() => expect(calls()).toEqual(["POST /payroll/runs/r1/lock"]));
  });

  it("requires a reason to void", async () => {
    const onChanged = renderActions("draft");
    fireEvent.click(screen.getByRole("button", { name: "Void" }));
    expect(await screen.findByText("Void this pay run?")).toBeTruthy();
    const submit = screen.getAllByRole("button", { name: "Void" }).at(-1)!;
    fireEvent.click(submit);
    expect(await screen.findByText("A reason is required")).toBeTruthy();
    expect(calls()).toEqual([]);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Wrong month" } });
    fireEvent.click(submit);
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(calls()).toEqual(["POST /payroll/runs/r1/void"]);
    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]?.body))).toEqual({
      reason: "Wrong month",
    });
  });

  it("downloads the export with the chosen format", async () => {
    fetchMock.mockImplementation(
      async () => new Response("a,b\n", { status: 200, headers: { "Content-Type": "text/csv" } }),
    );
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    renderActions("calculated");
    fireEvent.click(screen.getByRole("button", { name: "Export Excel" }));
    await waitFor(() => expect(calls()).toEqual(["GET /payroll/runs/r1/export?format=xlsx"]));
  });
});

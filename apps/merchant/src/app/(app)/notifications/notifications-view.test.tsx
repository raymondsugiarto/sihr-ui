import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { envelope, notification, page } from "@/components/notifications/test-utils";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/auth-provider", () => ({ useAuth: () => ({ user: { role: "hr" } }) }));

import { NotificationsView } from "./notifications-view";

const fetchMock = vi.fn<typeof fetch>();
let items = [notification(), notification({ id: "n2", title: "Old one", readAt: "x" })];

function renderView() {
  return render(
    <I18nProvider>
      <NotificationsView />
    </I18nProvider>,
  );
}

const urls = () => fetchMock.mock.calls.map(([u]) => String(u));

describe("NotificationsView", () => {
  beforeEach(() => {
    items = [notification(), notification({ id: "n2", title: "Old one", readAt: "x" })];
    push.mockReset();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes("read-all")) return envelope({ updated: 1 });
      if (url.endsWith("/read") && init?.method === "POST") return envelope(notification());
      return envelope(
        page(url.includes("unreadOnly=true") ? items.filter((n) => !n.readAt) : items),
      );
    });
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("lists notifications and filters unread", async () => {
    renderView();
    expect(await screen.findByText("Old one")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Unread" }));
    await waitFor(() => expect(urls().some((u) => u.includes("unreadOnly=true"))).toBe(true));
    await waitFor(() => expect(screen.queryByText("Old one")).toBeNull());
    expect(screen.getByText("New leave request")).toBeTruthy();
  });

  it("marks all as read and reloads", async () => {
    renderView();
    await screen.findByText("Old one");
    const before = urls().filter((u) => u.includes("/notifications?")).length;
    fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    await waitFor(() =>
      expect(urls().some((u) => u.includes("/notifications/read-all"))).toBe(true),
    );
    await waitFor(() =>
      expect(urls().filter((u) => u.includes("/notifications?")).length).toBeGreaterThan(before),
    );
  });

  it("opens an item: mark read and navigate", async () => {
    renderView();
    fireEvent.click(await screen.findByRole("button", { name: /Open New leave request/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/leave/inbox"));
  });

  it("shows the empty state", async () => {
    items = [];
    renderView();
    expect(await screen.findByText("You have no notifications.")).toBeTruthy();
  });

  it("shows the error state with retry", async () => {
    fetchMock.mockImplementation(async () => envelope({}, 500));
    renderView();
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });
});

import * as React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { envelope, notification, page } from "./test-utils";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: React.ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/components/auth-provider", () => ({ useAuth: () => ({ user: { role: "hr" } }) }));

import { NotificationBell } from "./notification-bell";

const fetchMock = vi.fn<typeof fetch>();
let unread = 3;

function route(url: string, method: string): Response {
  if (url.includes("/notifications/unread-count")) return envelope({ count: unread });
  if (url.includes("/notifications/read-all")) return envelope({ updated: unread });
  if (url.endsWith("/read") && method === "POST") return envelope(notification({ readAt: "now" }));
  if (url.includes("/notifications?"))
    return envelope(page([notification(), notification({ id: "n2", readAt: "x", title: "Old" })]));
  return envelope({});
}

function renderBell() {
  return render(
    <I18nProvider>
      <NotificationBell />
    </I18nProvider>,
  );
}

describe("NotificationBell", () => {
  beforeEach(() => {
    unread = 3;
    push.mockReset();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input, init) =>
      route(String(input), init?.method ?? "GET"),
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("shows the unread count in the badge", async () => {
    renderBell();
    expect((await screen.findByTestId("notification-badge")).textContent).toBe("3");
    expect(screen.getByRole("button", { name: /3 unread/i })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("3 unread notifications");
  });

  it("caps the badge at 99+", async () => {
    unread = 250;
    renderBell();
    expect((await screen.findByTestId("notification-badge")).textContent).toBe("99+");
  });

  it("hides the badge at 0", async () => {
    unread = 0;
    renderBell();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByTestId("notification-badge")).toBeNull();
    expect(screen.getByRole("button", { name: "Notifications" })).toBeTruthy();
  });

  it("marks read and navigates when an item is clicked", async () => {
    renderBell();
    await screen.findByTestId("notification-badge");
    fireEvent.click(screen.getByRole("button", { name: /3 unread/i }));
    fireEvent.click(await screen.findByRole("button", { name: /Open New leave request/ }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/leave/inbox"));
    const calls = fetchMock.mock.calls.map(([u, i]) => `${i?.method ?? "GET"} ${String(u)}`);
    expect(calls.some((c) => c.startsWith("POST") && c.includes("/notifications/n1/read"))).toBe(
      true,
    );
  });

  it("does not call mark-read for an already read item", async () => {
    renderBell();
    fireEvent.click(await screen.findByRole("button", { name: /3 unread/i }));
    fireEvent.click(await screen.findByRole("button", { name: /Open Old/ }));
    await waitFor(() => expect(push).toHaveBeenCalled());
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes("/notifications/n2/read"))).toBe(
      false,
    );
  });

  it("marks all as read and links to the full page", async () => {
    renderBell();
    fireEvent.click(await screen.findByRole("button", { name: /3 unread/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Mark all as read" }));
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([u]) => String(u).includes("/notifications/read-all")),
      ).toBe(true),
    );
    expect(screen.getByText("View all").closest("a")?.getAttribute("href")).toBe("/notifications");
  });

  it("polls every 60 s while visible", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderBell();
    const countCalls = () =>
      fetchMock.mock.calls.filter(([u]) => String(u).includes("unread-count")).length;
    await waitFor(() => expect(countCalls()).toBe(1));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(countCalls()).toBe(2);
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() => expect(countCalls()).toBe(3));
  });
});

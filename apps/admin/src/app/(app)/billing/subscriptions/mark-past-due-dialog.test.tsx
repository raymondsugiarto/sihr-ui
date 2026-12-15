import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { envelope } from "@/components/billing/test-utils";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { MarkPastDueDialog } from "./mark-past-due-dialog";

const fetchMock = vi.fn<typeof fetch>();
const urls = () => fetchMock.mock.calls.map(([u]) => String(u).replace(/^https?:\/\/[^/]+/, ""));
const button = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;

describe("MarkPastDueDialog", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (u) =>
      envelope({ dryRun: String(u).includes("dryRun=true"), marked: 2, tenantIds: ["a", "b"] }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("only marks after a dry run showed the count", async () => {
    const onDone = vi.fn();
    render(
      <I18nProvider>
        <MarkPastDueDialog open onOpenChange={vi.fn()} onDone={onDone} />
      </I18nProvider>,
    );
    expect(button(/Mark 0 past-due/).disabled).toBe(true);
    fireEvent.click(button(/Preview/));
    expect(await screen.findByText("2 subscriptions would be marked past-due.")).toBeTruthy();
    fireEvent.click(button(/Mark 2 past-due/));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(urls()).toEqual([
      "/api/v1/platform/billing/subscriptions/mark-past-due?dryRun=true",
      "/api/v1/platform/billing/subscriptions/mark-past-due?dryRun=false",
    ]);
  });
});

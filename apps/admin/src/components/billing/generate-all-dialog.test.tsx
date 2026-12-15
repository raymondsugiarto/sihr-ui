import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { envelope, invoice } from "./test-utils";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { GenerateAllDialog } from "./generate-all-dialog";

const fetchMock = vi.fn<typeof fetch>();
const urls = () => fetchMock.mock.calls.map(([u]) => String(u).replace(/^https?:\/\/[^/]+/, ""));
const button = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;

const preview = {
  dryRun: true,
  created: 1,
  skipped: 1,
  failed: 0,
  items: [
    {
      tenantId: "t1",
      tenantCode: "ACME",
      result: "would_create",
      reason: "",
      invoice: invoice("draft"),
    },
    {
      tenantId: "t2",
      tenantCode: "BETA",
      result: "skipped",
      reason: "already billed",
      invoice: null,
    },
  ],
};

describe("GenerateAllDialog", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (u) =>
      String(u).includes("dryRun=true")
        ? envelope(preview)
        : envelope({ ...preview, dryRun: false, created: 1 }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("previews created, skipped and failed before anything is created", async () => {
    const onDone = vi.fn();
    render(
      <I18nProvider>
        <GenerateAllDialog open onOpenChange={vi.fn()} onDone={onDone} />
      </I18nProvider>,
    );
    expect(button(/Create 0 drafts/).disabled).toBe(true);
    fireEvent.click(button(/Preview/));
    expect(await screen.findByText("1 would be created, 1 skipped, 0 failed.")).toBeTruthy();
    expect(screen.getByText("already billed")).toBeTruthy();
    expect(urls()).toEqual(["/api/v1/platform/billing/invoices/generate-all?dryRun=true"]);

    fireEvent.click(button(/Create 1 drafts/));
    expect(await screen.findByText("1 created, 1 skipped, 0 failed.")).toBeTruthy();
    expect(urls()[1]).toBe("/api/v1/platform/billing/invoices/generate-all?dryRun=false");
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });
});

import * as React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { I18nProvider } from "@hr/core/i18n";
import { ReportsHubView } from "./reports-hub-view";

afterEach(cleanup);

describe("ReportsHubView", () => {
  it("links to the three reports and the existing balance and overtime pages", () => {
    render(
      <I18nProvider>
        <ReportsHubView />
      </I18nProvider>,
    );
    const hrefs = screen.getAllByRole("link").map((l) => l.getAttribute("href"));
    expect(hrefs).toEqual([
      "/reports/attendance",
      "/reports/leave",
      "/reports/headcount",
      "/leave/balances",
      "/overtime/summary",
    ]);
  });
});

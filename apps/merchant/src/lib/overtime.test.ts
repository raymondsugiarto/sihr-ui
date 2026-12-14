import { describe, expect, it } from "vitest";
import {
  formatHm,
  isRounded,
  MONTH_RE,
  overtimeCancelNoteRequired,
  roundMinutes,
  summaryTotals,
  timeRange,
} from "./overtime";

describe("formatHm", () => {
  it("prints h:mm with padded minutes", () => {
    expect(formatHm(90)).toBe("1:30");
    expect(formatHm(5)).toBe("0:05");
    expect(formatHm(600)).toBe("10:00");
    expect(formatHm(0)).toBe("0:00");
    expect(formatHm(125.4)).toBe("2:05");
  });
  it("guards bad input", () => {
    expect(formatHm(-10)).toBe("0:00");
    expect(formatHm(Number.NaN)).toBe("0:00");
  });
});

describe("roundMinutes (mirrors the backend)", () => {
  it("keeps minutes when there is no step", () => {
    expect(roundMinutes(47, 0, "down")).toBe(47);
  });
  it("floors for down", () => {
    expect(roundMinutes(59, 30, "down")).toBe(30);
    expect(roundMinutes(44, 15, "down")).toBe(30);
    expect(roundMinutes(10, 15, "down")).toBe(0);
  });
  it("rounds halves up for nearest", () => {
    expect(roundMinutes(52, 15, "nearest")).toBe(45);
    expect(roundMinutes(53, 15, "nearest")).toBe(60);
    expect(roundMinutes(15, 30, "nearest")).toBe(30);
    expect(roundMinutes(14, 30, "nearest")).toBe(0);
  });
});

describe("summaryTotals", () => {
  it("sums every row", () => {
    expect(
      summaryTotals([
        { requestCount: 2, computedMinutes: 130, paidMinutes: 120 },
        { requestCount: 1, computedMinutes: 50, paidMinutes: 45 },
      ]),
    ).toEqual({ employees: 2, requestCount: 3, computedMinutes: 180, paidMinutes: 165 });
  });
  it("is zero for no rows", () => {
    expect(summaryTotals([])).toEqual({
      employees: 0,
      requestCount: 0,
      computedMinutes: 0,
      paidMinutes: 0,
    });
  });
});

describe("request helpers", () => {
  it("flags rounding", () => {
    expect(isRounded({ minutes: 50, paidMinutes: 45 })).toBe(true);
    expect(isRounded({ minutes: 60, paidMinutes: 60 })).toBe(false);
  });
  it("marks the next day for cross-midnight ranges", () => {
    expect(timeRange({ startTime: "18:00", endTime: "21:30", crossesMidnight: false })).toBe(
      "18:00 – 21:30",
    );
    expect(timeRange({ startTime: "22:00", endTime: "01:00", crossesMidnight: true })).toBe(
      "22:00 – 01:00 (+1)",
    );
  });
  it("requires a cancel note only for approved requests", () => {
    expect(overtimeCancelNoteRequired({ status: "approved" })).toBe(true);
    expect(overtimeCancelNoteRequired({ status: "pending" })).toBe(false);
  });
  it("validates month keys", () => {
    expect(MONTH_RE.test("2026-12")).toBe(true);
    expect(MONTH_RE.test("2026-13")).toBe(false);
    expect(MONTH_RE.test("")).toBe(false);
  });
});

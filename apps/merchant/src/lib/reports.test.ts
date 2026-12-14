import { describe, expect, it } from "vitest";
import { BAR_STEPS, barStep, currentMonthRange, optionalId, validateRange } from "./reports";

describe("currentMonthRange", () => {
  it("spans the whole month of today", () => {
    expect(currentMonthRange("2026-12-14")).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(currentMonthRange("2028-02-10")).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });
});

describe("validateRange", () => {
  it("accepts a valid range, counting both ends", () => {
    expect(validateRange({ from: "2026-12-01", to: "2026-12-31" }, 62)).toBeNull();
    // 62 days inclusive
    expect(validateRange({ from: "2026-10-01", to: "2026-12-01" }, 62)).toBeNull();
    expect(validateRange({ from: "2026-12-01", to: "2026-12-01" }, 62)).toBeNull();
  });

  it("rejects missing, reversed and too long ranges", () => {
    expect(validateRange({ from: "", to: "2026-12-01" }, 62)).toEqual({
      key: "reports.range.required",
    });
    expect(validateRange({ from: "2026-12-02", to: "2026-12-01" }, 62)).toEqual({
      key: "reports.range.order",
    });
    expect(validateRange({ from: "2026-10-01", to: "2026-12-02" }, 62)).toEqual({
      key: "reports.range.tooLong",
      max: 62,
    });
    expect(validateRange({ from: "2026-01-01", to: "2026-12-31" }, 366)).toBeNull();
    expect(validateRange({ from: "2025-12-30", to: "2026-12-31" }, 366)).toEqual({
      key: "reports.range.tooLong",
      max: 366,
    });
  });
});

describe("helpers", () => {
  it("drops empty ids", () => {
    expect(optionalId("")).toBeUndefined();
    expect(optionalId(undefined)).toBeUndefined();
    expect(optionalId("d1")).toBe("d1");
  });

  it("maps values to bar steps", () => {
    expect(barStep(0, 10)).toBe(0);
    expect(barStep(5, 0)).toBe(0);
    expect(barStep(10, 10)).toBe(BAR_STEPS);
    expect(barStep(1, 1000)).toBe(1);
    expect(barStep(5, 10)).toBe(BAR_STEPS / 2);
  });
});

import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  diffDays,
  eachDay,
  endOfMonth,
  isCivilDate,
  isoWeekday,
  startOfIsoWeek,
} from "./dates";

describe("civil dates", () => {
  it("validates real calendar dates", () => {
    expect(isCivilDate("2026-02-28")).toBe(true);
    expect(isCivilDate("2026-02-29")).toBe(false);
    expect(isCivilDate("2028-02-29")).toBe(true);
    expect(isCivilDate("2026-1-01")).toBe(false);
  });

  it("does arithmetic without browser-zone drift", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(diffDays("2026-11-01", "2026-11-30")).toBe(29);
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-01");
    expect(endOfMonth("2026-02-10")).toBe("2026-02-28");
  });

  it("uses ISO weekdays (Mon=1..Sun=7) and Monday week starts", () => {
    expect(isoWeekday("2026-11-30")).toBe(1); // Monday
    expect(isoWeekday("2026-12-06")).toBe(7); // Sunday
    expect(startOfIsoWeek("2026-12-06")).toBe("2026-11-30");
    expect(startOfIsoWeek("2026-11-30")).toBe("2026-11-30");
  });

  it("lists every day of a range inclusively", () => {
    expect(eachDay("2026-11-29", "2026-12-01")).toEqual(["2026-11-29", "2026-11-30", "2026-12-01"]);
    expect(eachDay("2026-12-01", "2026-11-30")).toEqual([]);
  });
});

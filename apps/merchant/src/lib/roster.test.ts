import { describe, expect, it } from "vitest";
import type { AssignmentOutput, ShiftOutput } from "@hr/api/merchant";
import {
  assignmentWindow,
  cellKey,
  crossesMidnight,
  cycleIndex,
  employeeTotals,
  indexAssignments,
  indexWarnings,
  mergeWarnings,
  rosterRange,
  shiftAnchor,
  shiftSpanMinutes,
  shiftTimeLabel,
  shiftWorkMinutes,
} from "./roster";

function shift(over: Partial<ShiftOutput> = {}): ShiftOutput {
  return {
    id: "s1",
    code: "M",
    name: "Morning",
    startTime: "08:00",
    endTime: "17:00",
    breakMinutes: 60,
    color: "#3366ff",
    isActive: true,
    crossesMidnight: false,
    durationMinutes: 540,
    workMinutes: 480,
    createdAt: "",
    updatedAt: "",
    ...over,
  };
}

function assignment(over: Partial<AssignmentOutput> = {}): AssignmentOutput {
  return {
    id: "a1",
    employeeId: "e1",
    date: "2026-11-30",
    type: "shift",
    shiftId: "s1",
    shift: shift(),
    startsAt: "2026-11-30T01:00:00Z",
    endsAt: "2026-11-30T10:00:00Z",
    status: "draft",
    publishedAt: null,
    note: "",
    source: "manual",
    updatedAt: "",
    ...over,
  };
}

describe("roster ranges", () => {
  it("week view is Monday..Sunday around the anchor", () => {
    const r = rosterRange("2026-12-03", "week");
    expect(r.startDate).toBe("2026-11-30");
    expect(r.endDate).toBe("2026-12-06");
    expect(r.days).toHaveLength(7);
  });

  it("month view covers the whole month (within the 62-day limit)", () => {
    const r = rosterRange("2026-02-14", "month");
    expect(r.startDate).toBe("2026-02-01");
    expect(r.endDate).toBe("2026-02-28");
    expect(r.days).toHaveLength(28);
  });

  it("navigates by period", () => {
    expect(shiftAnchor("2026-12-03", "week", -1)).toBe("2026-11-23");
    expect(shiftAnchor("2026-01-31", "month", 1)).toBe("2026-02-01");
  });
});

describe("cross-midnight shifts", () => {
  it("detects night shifts (end <= start)", () => {
    expect(crossesMidnight("22:00", "06:00")).toBe(true);
    expect(crossesMidnight("08:00", "17:00")).toBe(false);
    expect(crossesMidnight("08:00", "08:00")).toBe(true); // 24 h shift
  });

  it("computes span and worked minutes across midnight", () => {
    expect(shiftSpanMinutes("22:00", "06:00")).toBe(480);
    expect(shiftWorkMinutes("22:00", "06:00", 30)).toBe(450);
    expect(shiftSpanMinutes("08:00", "17:00")).toBe(540);
    expect(shiftWorkMinutes("08:00", "08:30", 60)).toBe(0);
  });

  it("labels night shifts with +1", () => {
    expect(shiftTimeLabel({ startTime: "22:00", endTime: "06:00" })).toBe("22:00–06:00 +1");
    expect(shiftTimeLabel({ startTime: "08:00", endTime: "17:00" })).toBe("08:00–17:00");
  });

  it("shows the UTC window in the tenant zone and flags a next-day end", () => {
    // Night shift 22:00–06:00 Asia/Jakarta (UTC+7) on 2026-11-30.
    const night = assignment({ startsAt: "2026-11-30T15:00:00Z", endsAt: "2026-11-30T23:00:00Z" });
    expect(assignmentWindow(night, "Asia/Jakarta")).toEqual({
      start: "22:00",
      end: "06:00",
      endsNextDay: true,
    });
    const day = assignment();
    expect(assignmentWindow(day, "Asia/Jakarta")).toEqual({
      start: "08:00",
      end: "17:00",
      endsNextDay: false,
    });
    expect(assignmentWindow(assignment({ startsAt: null, endsAt: null }), "UTC")).toBeNull();
  });
});

describe("grid indexing", () => {
  it("indexes assignments and warnings by employee and date", () => {
    const idx = indexAssignments([assignment(), assignment({ id: "a2", date: "2026-12-01" })]);
    expect(idx.get(cellKey("e1", "2026-12-01"))?.id).toBe("a2");
    const w = indexWarnings([
      { employeeId: "e1", date: "2026-11-30", code: "overlap", message: "x" },
      { employeeId: "e1", date: "2026-11-30", code: "min_rest", message: "y" },
    ]);
    expect(w.get(cellKey("e1", "2026-11-30"))).toHaveLength(2);
  });

  it("replaces warnings of the cells a write touched", () => {
    const prev = [
      { employeeId: "e1", date: "2026-11-30", code: "overlap" as const, message: "old" },
      { employeeId: "e2", date: "2026-11-30", code: "min_rest" as const, message: "keep" },
    ];
    const merged = mergeWarnings(prev, [{ employeeId: "e1", date: "2026-11-30" }], []);
    expect(merged.map((w) => w.message)).toEqual(["keep"]);
  });

  it("totals worked minutes, days off and drafts per employee", () => {
    const idx = indexAssignments([
      assignment(),
      assignment({ id: "a2", date: "2026-12-01", status: "published" }),
      assignment({ id: "a3", date: "2026-12-02", type: "day_off", shift: null, shiftId: null }),
    ]);
    expect(
      employeeTotals("e1", ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03"], idx),
    ).toEqual({
      minutes: 960,
      shifts: 2,
      daysOff: 1,
      drafts: 2,
    });
  });
});

describe("template cycles", () => {
  it("maps dates onto the cycle from the anchor (also before it)", () => {
    expect(cycleIndex("2026-11-30", "2026-11-30", 8)).toBe(0);
    expect(cycleIndex("2026-11-30", "2026-12-08", 8)).toBe(0);
    expect(cycleIndex("2026-11-30", "2026-12-03", 8)).toBe(3);
    expect(cycleIndex("2026-11-30", "2026-11-29", 8)).toBe(7);
  });
});

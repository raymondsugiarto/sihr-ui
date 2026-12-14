import { describe, expect, it } from "vitest";
import type { LeaveCalendarDayOutput, LeaveRequestOutput } from "@hr/api/merchant";
import {
  calendarRange,
  canCancelRequest,
  canDecideRequest,
  cancelNoteRequired,
  formatUnits,
  halfDayParts,
  indexCalendar,
  isUpcoming,
  leaveTone,
  LEAVE_TONES,
  monthWeeks,
  yearOptions,
} from "./leave";

type Req = Pick<
  LeaveRequestOutput,
  "status" | "startDate" | "endDate" | "startHalfDay" | "endHalfDay"
>;
const req = (over: Partial<Req> = {}): Req => ({
  status: "approved",
  startDate: "2026-12-20",
  endDate: "2026-12-22",
  startHalfDay: false,
  endHalfDay: false,
  ...over,
});

describe("formatUnits", () => {
  it("prints whole and half days", () => {
    expect(formatUnits(2)).toBe("2");
    expect(formatUnits(0.5)).toBe("0.5");
    expect(formatUnits(12.5)).toBe("12.5");
    expect(formatUnits(Number.NaN)).toBe("—");
  });
});

describe("halfDayParts", () => {
  it("reports each half-day end", () => {
    expect(halfDayParts(req({ startHalfDay: true, endHalfDay: true }))).toEqual(["start", "end"]);
    expect(halfDayParts(req())).toEqual([]);
  });
  it("treats a single-day request as a start half day only", () => {
    expect(
      halfDayParts(req({ endDate: "2026-12-20", startHalfDay: true, endHalfDay: true })),
    ).toEqual(["start"]);
  });
});

describe("cancel rules", () => {
  const today = "2026-12-12";
  it("lets HR/admin cancel pending requests and upcoming approved ones", () => {
    expect(canCancelRequest("hr", req({ status: "pending" }), today)).toBe(true);
    expect(canCancelRequest("tenant_admin", req(), today)).toBe(true);
  });
  it("refuses started, past, rejected and cancelled requests", () => {
    expect(canCancelRequest("hr", req({ startDate: today }), today)).toBe(false);
    expect(canCancelRequest("hr", req({ startDate: "2026-12-01" }), today)).toBe(false);
    expect(canCancelRequest("hr", req({ status: "rejected" }), today)).toBe(false);
    expect(canCancelRequest("hr", req({ status: "cancelled" }), today)).toBe(false);
  });
  it("never lets managers or employees cancel from the portal", () => {
    expect(canCancelRequest("manager", req({ status: "pending" }), today)).toBe(false);
    expect(canCancelRequest("employee", req({ status: "pending" }), today)).toBe(false);
    expect(canCancelRequest(null, req(), today)).toBe(false);
  });
  it("requires a note only for approved requests", () => {
    expect(cancelNoteRequired({ status: "approved" })).toBe(true);
    expect(cancelNoteRequired({ status: "pending" })).toBe(false);
  });
  it("knows upcoming and decidable", () => {
    expect(isUpcoming({ startDate: "2026-12-13" }, "2026-12-12")).toBe(true);
    expect(canDecideRequest({ status: "pending" })).toBe(true);
    expect(canDecideRequest({ status: "approved" })).toBe(false);
  });
});

describe("calendar grid", () => {
  it("builds Monday-first weeks that cover the month", () => {
    const weeks = monthWeeks("2026-12-15");
    expect(weeks[0]?.[0]?.date).toBe("2026-11-30");
    expect(weeks[0]?.[0]?.inMonth).toBe(false);
    expect(weeks[0]?.[1]?.date).toBe("2026-12-01");
    expect(weeks[0]?.[1]?.inMonth).toBe(true);
    const last = weeks[weeks.length - 1]!;
    expect(last[6]?.date).toBe("2027-01-03");
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });
  it("requests at most 42 days, inside the backend cap", () => {
    for (const m of ["2026-02-10", "2026-05-01", "2026-12-31"]) {
      const { startDate, endDate } = calendarRange(m);
      const days = monthWeeks(m).flat().length;
      expect(days).toBeLessThanOrEqual(42);
      expect(startDate).toBe(monthWeeks(m)[0]![0]!.date);
      expect(endDate).toBe(monthWeeks(m).flat().at(-1)!.date);
    }
  });
  it("sorts entries approved first, then by name", () => {
    const e = (name: string, status: "pending" | "approved") => ({
      requestId: name,
      employeeId: name,
      employeeNumber: "",
      employeeName: name,
      departmentId: "",
      leaveTypeId: "t",
      leaveTypeCode: "AL",
      leaveTypeName: "Annual",
      status,
      units: 1,
    });
    const days: LeaveCalendarDayOutput[] = [
      {
        date: "2026-12-01",
        entries: [e("Zed", "approved"), e("Amy", "pending"), e("Bob", "approved")],
      },
    ];
    expect(
      indexCalendar(days)
        .get("2026-12-01")
        ?.map((x) => x.employeeName),
    ).toEqual(["Bob", "Zed", "Amy"]);
  });
  it("gives a leave type a stable colour", () => {
    expect(leaveTone("AL")).toBe(leaveTone("AL"));
    expect(LEAVE_TONES).toContain(leaveTone("SICK"));
  });
});

describe("yearOptions", () => {
  it("offers next year down to two years back", () => {
    expect(yearOptions("2026-12-12")).toEqual([2027, 2026, 2025, 2024]);
  });
});

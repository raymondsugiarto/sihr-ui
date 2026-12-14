import { describe, expect, it } from "vitest";
import {
  civilDateInZone,
  formatCivilDate,
  formatDateTime,
  formatDistance,
  formatMinutes,
  formatRelativeTime,
  formatTime,
  todayInZone,
} from "./format";

describe("timezone display (UTC stored, tenant zone shown)", () => {
  const instant = "2026-11-30T17:30:00Z";

  it("formats instants in the tenant time zone, not the browser zone", () => {
    expect(formatTime(instant, "Asia/Jakarta")).toBe("00:30"); // UTC+7, next day
    expect(formatTime(instant, "UTC")).toBe("17:30");
    expect(formatTime(instant, "Asia/Makassar")).toBe("01:30"); // UTC+8
  });

  it("derives the tenant-local calendar date", () => {
    expect(civilDateInZone(instant, "Asia/Jakarta")).toBe("2026-12-01");
    expect(civilDateInZone(instant, "America/New_York")).toBe("2026-11-30");
    expect(todayInZone("Asia/Jayapura", new Date("2026-11-30T16:00:00Z"))).toBe("2026-12-01");
  });

  it("formats date-times with day, month and 24h time", () => {
    expect(formatDateTime(instant, "Asia/Jakarta", "en")).toMatch(/01 Dec 2026.*00:30/);
    expect(formatDateTime(null, "Asia/Jakarta")).toBe("—");
    expect(formatDateTime("not-a-date", "UTC")).toBe("—");
  });

  it("formats civil dates without shifting the day", () => {
    expect(formatCivilDate("2026-12-01", "en")).toBe("01 Dec 2026");
    expect(formatCivilDate("2026-12-01", "en", "weekday")).toBe("Tue");
    expect(formatCivilDate("2026-12-01", "id", "long")).toMatch(/Des/);
  });
});

describe("numbers", () => {
  it("formats minutes and distances", () => {
    expect(formatMinutes(450)).toBe("7h 30m");
    expect(formatMinutes(480)).toBe("8h");
    expect(formatMinutes(15)).toBe("15m");
    expect(formatDistance(120.4)).toBe("120 m");
    expect(formatDistance(1530)).toBe("1.5 km");
    expect(formatDistance(null)).toBe("—");
  });
});

describe("formatRelativeTime", () => {
  const now = new Date("2026-12-14T10:00:00Z");
  it("formats minutes, hours and days in both locales", () => {
    expect(formatRelativeTime("2026-12-14T09:55:00Z", "en", now)).toBe("5 minutes ago");
    expect(formatRelativeTime("2026-12-14T07:00:00Z", "en", now)).toBe("3 hours ago");
    expect(formatRelativeTime("2026-12-12T10:00:00Z", "en", now)).toBe("2 days ago");
    expect(formatRelativeTime("2026-12-14T09:55:00Z", "id", now)).toContain("5 menit");
  });
  it("handles now and invalid input", () => {
    expect(formatRelativeTime("2026-12-14T09:59:50Z", "en", now)).toBe("now");
    expect(formatRelativeTime(null)).toBe("—");
    expect(formatRelativeTime("nope")).toBe("—");
  });
});

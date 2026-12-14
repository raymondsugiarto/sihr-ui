import { describe, expect, it } from "vitest";
import { NOTIFICATION_TYPES } from "@hr/api/merchant";
import { badgeLabel, notificationHref } from "./notifications";

describe("notificationHref", () => {
  it("routes leave and overtime by submitted vs reviewed/cancelled", () => {
    expect(notificationHref("leave.submitted")).toBe("/leave/inbox");
    expect(notificationHref("leave.reviewed")).toBe("/leave/requests");
    expect(notificationHref("leave.cancelled")).toBe("/leave/requests");
    expect(notificationHref("overtime.submitted")).toBe("/overtime/inbox");
    expect(notificationHref("overtime.reviewed")).toBe("/overtime/requests");
    expect(notificationHref("overtime.cancelled")).toBe("/overtime/requests");
  });

  it("routes attendance and roster", () => {
    expect(notificationHref("attendance.pending_approval")).toBe("/approvals");
    expect(notificationHref("attendance.correction_submitted")).toBe("/approvals");
    expect(notificationHref("attendance.reviewed")).toBe("/attendance/daily");
    expect(notificationHref("attendance.correction_reviewed")).toBe("/attendance/daily");
    expect(notificationHref("roster.published")).toBe("/roster");
    expect(notificationHref("roster.changed", "hr")).toBe("/roster");
    expect(notificationHref("roster.changed", "manager")).toBe("/roster/team");
  });

  it("has no target for account notices and only returns app paths", () => {
    expect(notificationHref("account.invite")).toBeNull();
    expect(notificationHref("account.password_reset")).toBeNull();
    for (const t of NOTIFICATION_TYPES) {
      const href = notificationHref(t);
      if (href) expect(href.startsWith("/") && !href.startsWith("//")).toBe(true);
    }
  });
});

describe("badgeLabel", () => {
  it("caps at 99+", () => {
    expect(badgeLabel(5)).toBe("5");
    expect(badgeLabel(99)).toBe("99");
    expect(badgeLabel(100)).toBe("99+");
  });
});

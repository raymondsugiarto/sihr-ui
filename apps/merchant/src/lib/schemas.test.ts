import { describe, expect, it } from "vitest";
import {
  bulkAssignSchema,
  cancelNoteSchema,
  changePasswordSchema,
  employeeSchema,
  leaveAllocateSchema,
  overtimeRulesSchema,
  leaveAllocateYearSchema,
  leaveTypeSchema,
  rejectNoteSchema,
  settingsSchema,
  shiftSchema,
  signupSchema,
  templateSchema,
  workLocationSchema,
} from "./schemas";
import { emptyEmployeeValues } from "./employee-form";

const signup = {
  companyName: "Acme Indonesia",
  companyCode: "acme",
  adminFullName: "Rina",
  adminEmail: "rina@acme.test",
  password: "S3cure-pass1",
  confirmPassword: "S3cure-pass1",
  timezone: "Asia/Jakarta",
  locale: "en" as const,
  phone: "",
  industry: "",
};

const issues = (r: { success: boolean; error?: { issues: Array<{ path: PropertyKey[] }> } }) =>
  r.success ? [] : (r.error?.issues ?? []).map((i) => i.path.join("."));

describe("signup schema", () => {
  it("normalises the company code to upper case", () => {
    expect(signupSchema.parse(signup).companyCode).toBe("ACME");
  });

  it("rejects bad codes, weak passwords and mismatched confirmation", () => {
    expect(issues(signupSchema.safeParse({ ...signup, companyCode: "ac" }))).toContain(
      "companyCode",
    );
    expect(issues(signupSchema.safeParse({ ...signup, companyCode: "ac-me" }))).toContain(
      "companyCode",
    );
    expect(
      issues(
        signupSchema.safeParse({ ...signup, password: "password", confirmPassword: "password" }),
      ),
    ).toContain("password");
    expect(issues(signupSchema.safeParse({ ...signup, confirmPassword: "other1234" }))).toContain(
      "confirmPassword",
    );
  });
});

describe("password change", () => {
  it("requires a different, policy-compliant password", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "a",
        newPassword: "N3wpassword",
        confirmPassword: "N3wpassword",
      }).success,
    ).toBe(true);
    expect(
      issues(
        changePasswordSchema.safeParse({
          currentPassword: "Same1234",
          newPassword: "Same1234",
          confirmPassword: "Same1234",
        }),
      ),
    ).toContain("newPassword");
  });
});

describe("employee schema", () => {
  const base = {
    ...emptyEmployeeValues("2026-11-30"),
    employeeNumber: "E1",
    fullName: "Budi Santoso",
  };

  it("accepts the minimal required fields (number, name, join date, type)", () => {
    expect(employeeSchema.safeParse(base).success).toBe(true);
  });

  it("validates dates, email and the primary location", () => {
    expect(issues(employeeSchema.safeParse({ ...base, joinDate: "" }))).toContain("joinDate");
    expect(issues(employeeSchema.safeParse({ ...base, birthDate: "2026-02-30" }))).toContain(
      "birthDate",
    );
    expect(issues(employeeSchema.safeParse({ ...base, email: "nope" }))).toContain("email");
    expect(
      issues(
        employeeSchema.safeParse({ ...base, primaryWorkLocationId: "x", workLocationIds: [] }),
      ),
    ).toContain("primaryWorkLocationId");
    expect(
      issues(
        employeeSchema.safeParse({ ...base, status: "terminated", terminationDate: "2026-01-01" }),
      ),
    ).toContain("terminationDate");
  });
});

describe("work location (geofence)", () => {
  const loc = {
    code: "HQ",
    name: "HQ",
    address: "",
    latitude: -6.2,
    longitude: 106.8,
    radiusMeters: 100,
    isActive: true,
  };
  it("bounds latitude, longitude and radius like the backend", () => {
    expect(workLocationSchema.safeParse(loc).success).toBe(true);
    expect(issues(workLocationSchema.safeParse({ ...loc, latitude: 91 }))).toContain("latitude");
    expect(issues(workLocationSchema.safeParse({ ...loc, longitude: -181 }))).toContain(
      "longitude",
    );
    expect(issues(workLocationSchema.safeParse({ ...loc, radiusMeters: 5 }))).toContain(
      "radiusMeters",
    );
    expect(issues(workLocationSchema.safeParse({ ...loc, code: "H Q" }))).toContain("code");
  });
});

describe("shift schema", () => {
  const shift = {
    code: "N",
    name: "Night",
    startTime: "22:00",
    endTime: "06:00",
    breakMinutes: 30,
    color: "#112233",
    isActive: true,
  };
  it("accepts cross-midnight shifts and validates HH:MM / colour", () => {
    expect(shiftSchema.safeParse(shift).success).toBe(true);
    expect(issues(shiftSchema.safeParse({ ...shift, startTime: "24:00" }))).toContain("startTime");
    expect(issues(shiftSchema.safeParse({ ...shift, color: "red" }))).toContain("color");
    expect(issues(shiftSchema.safeParse({ ...shift, breakMinutes: 481 }))).toContain(
      "breakMinutes",
    );
  });
});

describe("settings schema", () => {
  const s = {
    timezone: "Asia/Jakarta",
    locale: "id" as const,
    workingDays: [1, 2, 3, 4, 5],
    lateGraceMinutes: 10,
    earlyLeaveGraceMinutes: 10,
    maxAccuracyMeters: 100,
    lowAccuracyAction: "pending" as const,
    mockLocationAction: "reject" as const,
    deviceBindingEnabled: false,
    approverMode: "manager_or_hr" as const,
    clockInWindowMinutes: 240,
    maxDailyHours: 12,
    maxWeeklyHours: 48,
    minRestHours: 8,
  };
  it("requires at least one working day and bounded numbers", () => {
    expect(settingsSchema.safeParse(s).success).toBe(true);
    expect(issues(settingsSchema.safeParse({ ...s, workingDays: [] }))).toContain("workingDays");
    expect(issues(settingsSchema.safeParse({ ...s, maxAccuracyMeters: 1 }))).toContain(
      "maxAccuracyMeters",
    );
    expect(issues(settingsSchema.safeParse({ ...s, lateGraceMinutes: Number.NaN }))).toContain(
      "lateGraceMinutes",
    );
  });
});

describe("roster forms", () => {
  it("requires a shift for shift days and an ordered range in bulk assign", () => {
    const b = {
      employeeIds: ["e1"],
      startDate: "2026-12-01",
      endDate: "2026-12-07",
      weekdays: [],
      type: "shift" as const,
      shiftId: "s1",
      overwrite: false,
    };
    expect(bulkAssignSchema.safeParse(b).success).toBe(true);
    expect(issues(bulkAssignSchema.safeParse({ ...b, shiftId: "" }))).toContain("shiftId");
    expect(issues(bulkAssignSchema.safeParse({ ...b, endDate: "2026-11-01" }))).toContain(
      "endDate",
    );
    expect(issues(bulkAssignSchema.safeParse({ ...b, type: "day_off", shiftId: "" }))).toEqual([]);
    expect(issues(bulkAssignSchema.safeParse({ ...b, employeeIds: [] }))).toContain("employeeIds");
  });

  it("requires a defined day and a shift on every shift day in templates", () => {
    const tpl = {
      name: "4-on-4-off",
      description: "",
      cycleDays: 2,
      days: [
        { dayIndex: 0, type: "shift" as const, shiftId: "s1" },
        { dayIndex: 1, type: "day_off" as const, shiftId: "" },
      ],
    };
    expect(templateSchema.safeParse(tpl).success).toBe(true);
    expect(
      templateSchema.safeParse({ ...tpl, days: [{ dayIndex: 0, type: "none", shiftId: "" }] })
        .success,
    ).toBe(false);
    expect(
      templateSchema.safeParse({ ...tpl, days: [{ dayIndex: 0, type: "shift", shiftId: "" }] })
        .success,
    ).toBe(false);
  });

  it("requires a reject note", () => {
    expect(rejectNoteSchema.safeParse({ note: " " }).success).toBe(false);
    expect(rejectNoteSchema.safeParse({ note: "Outside office" }).success).toBe(true);
  });
});

describe("leave forms", () => {
  const type = {
    code: "AL",
    name: "Annual leave",
    description: "",
    isPaid: true,
    defaultAnnualQuota: 12,
    requiresAttachment: false,
    allowHalfDay: true,
    isActive: true,
  };
  const allocate = {
    employeeId: "e1",
    leaveTypeId: "t1",
    year: 2026,
    mode: "set" as const,
    days: 12,
    note: "Yearly grant",
  };

  it("accepts a valid leave type and half-day quotas", () => {
    expect(leaveTypeSchema.safeParse(type).success).toBe(true);
    expect(leaveTypeSchema.safeParse({ ...type, defaultAnnualQuota: 7.5 }).success).toBe(true);
    expect(leaveTypeSchema.safeParse({ ...type, defaultAnnualQuota: 0 }).success).toBe(true);
  });

  it("mirrors the backend limits of a leave type", () => {
    expect(leaveTypeSchema.safeParse({ ...type, code: "A" }).success).toBe(false);
    expect(leaveTypeSchema.safeParse({ ...type, code: "AL-1" }).success).toBe(false);
    expect(leaveTypeSchema.safeParse({ ...type, code: "A".repeat(31) }).success).toBe(false);
    expect(leaveTypeSchema.safeParse({ ...type, name: " " }).success).toBe(false);
    expect(leaveTypeSchema.safeParse({ ...type, defaultAnnualQuota: 12.3 }).success).toBe(false);
    expect(leaveTypeSchema.safeParse({ ...type, defaultAnnualQuota: 367 }).success).toBe(false);
    expect(leaveTypeSchema.safeParse({ ...type, defaultAnnualQuota: -1 }).success).toBe(false);
    expect(leaveTypeSchema.safeParse({ ...type, defaultAnnualQuota: Number.NaN }).success).toBe(
      false,
    );
  });

  it("requires a note and an employee/type to allocate", () => {
    expect(leaveAllocateSchema.safeParse(allocate).success).toBe(true);
    expect(leaveAllocateSchema.safeParse({ ...allocate, note: " " }).success).toBe(false);
    expect(leaveAllocateSchema.safeParse({ ...allocate, employeeId: "" }).success).toBe(false);
    expect(leaveAllocateSchema.safeParse({ ...allocate, leaveTypeId: "" }).success).toBe(false);
    expect(leaveAllocateSchema.safeParse({ ...allocate, year: 1999 }).success).toBe(false);
  });

  it("allows a negative delta only when adjusting", () => {
    expect(leaveAllocateSchema.safeParse({ ...allocate, mode: "adjust", days: -2 }).success).toBe(
      true,
    );
    expect(leaveAllocateSchema.safeParse({ ...allocate, mode: "set", days: -2 }).success).toBe(
      false,
    );
    expect(leaveAllocateSchema.safeParse({ ...allocate, mode: "adjust", days: 400 }).success).toBe(
      false,
    );
  });

  it("validates the allocate-year form", () => {
    expect(
      leaveAllocateYearSchema.safeParse({ year: 2026, leaveTypeId: "", departmentId: "" }).success,
    ).toBe(true);
    expect(
      leaveAllocateYearSchema.safeParse({ year: 3000, leaveTypeId: "", departmentId: "" }).success,
    ).toBe(false);
  });
});

describe("cancellation note", () => {
  it("is mandatory and trimmed", () => {
    expect(cancelNoteSchema.safeParse({ note: "  " }).success).toBe(false);
    expect(cancelNoteSchema.safeParse({ note: "Project deadline moved" }).success).toBe(true);
  });
});

describe("overtime rules schema", () => {
  const ok = {
    minDurationMinutes: 30,
    maxHoursPerDay: 4,
    maxHoursPerMonth: 40,
    roundingMinutes: 15,
    roundingMode: "down" as const,
  };
  it("accepts valid rules, including no rounding and no minimum", () => {
    expect(overtimeRulesSchema.safeParse(ok).success).toBe(true);
    expect(
      overtimeRulesSchema.safeParse({ ...ok, minDurationMinutes: 0, roundingMinutes: 0 }).success,
    ).toBe(true);
  });
  it("requires the monthly maximum to cover the daily maximum", () => {
    const r = overtimeRulesSchema.safeParse({ ...ok, maxHoursPerDay: 10, maxHoursPerMonth: 5 });
    expect(r.success).toBe(false);
    expect(
      overtimeRulesSchema.safeParse({ ...ok, maxHoursPerDay: 5, maxHoursPerMonth: 5 }).success,
    ).toBe(true);
  });
  it("mirrors the backend ranges", () => {
    for (const bad of [
      { minDurationMinutes: 481 },
      { minDurationMinutes: -1 },
      { maxHoursPerDay: 0 },
      { maxHoursPerDay: 25 },
      { maxHoursPerMonth: 745 },
      { maxHoursPerMonth: 0 },
      { roundingMinutes: 10 },
      { roundingMode: "up" },
      { maxHoursPerDay: 1.5 },
      { maxHoursPerDay: Number.NaN },
    ])
      expect(overtimeRulesSchema.safeParse({ ...ok, ...bad }).success, JSON.stringify(bad)).toBe(
        false,
      );
  });
});

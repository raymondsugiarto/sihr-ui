/**
 * Form schemas. They mirror the backend `validate` tags (the server stays the source of truth
 * and its 422 field errors are shown as well).
 */
import { z } from "zod";
import { isCivilDate } from "@hr/core/dates";
import {
  HEX_COLOR_RE,
  HHMM_RE,
  codeSchema,
  companyCodeSchema,
  emailSchema,
  passwordSchema,
} from "@hr/core/validation";

const optionalText = (max: number) => z.string().trim().max(max);
const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || isCivilDate(v), "Use a valid date (YYYY-MM-DD)");
const optionalUuid = z.string().trim();

export const signupSchema = z
  .object({
    companyName: z.string().trim().min(2, "At least 2 characters").max(255),
    companyCode: companyCodeSchema,
    adminFullName: z.string().trim().min(2, "At least 2 characters").max(255),
    adminEmail: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    timezone: z.string().min(1),
    locale: z.enum(["en", "id"]),
    phone: optionalText(50),
    industry: optionalText(100),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const setPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password different from the current one",
  });

export const forgotPasswordSchema = z.object({
  companyCode: companyCodeSchema,
  email: emailSchema,
});

export const inviteUserSchema = z.object({
  fullName: z.string().trim().min(2, "At least 2 characters").max(255),
  email: emailSchema,
  role: z.enum(["tenant_admin", "hr", "manager", "employee"]),
});

export const companySchema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(255),
  legalName: optionalText(255),
  email: z.union([z.literal(""), emailSchema]),
  phone: optionalText(50),
  address: optionalText(2000),
  industry: optionalText(100),
  logoUrl: z.union([z.literal(""), z.url("Use a full URL (https://…)").max(1024)]),
});

const intIn = (min: number, max: number) =>
  z.number({ error: "Enter a number" }).int("Whole numbers only").min(min).max(max);

export const settingsSchema = z.object({
  timezone: z.string().min(1, "Time zone is required"),
  locale: z.enum(["en", "id"]),
  workingDays: z
    .array(z.number().int().min(1).max(7))
    .min(1, "Pick at least one working day")
    .max(7),
  lateGraceMinutes: intIn(0, 240),
  earlyLeaveGraceMinutes: intIn(0, 240),
  maxAccuracyMeters: intIn(5, 5000),
  lowAccuracyAction: z.enum(["pending", "reject"]),
  mockLocationAction: z.enum(["pending", "reject"]),
  deviceBindingEnabled: z.boolean(),
  approverMode: z.enum(["manager_or_hr", "hr_only"]),
  clockInWindowMinutes: intIn(0, 720),
  maxDailyHours: intIn(1, 24),
  maxWeeklyHours: intIn(1, 168),
  minRestHours: intIn(0, 24),
});

export const departmentSchema = z.object({
  code: codeSchema,
  name: z.string().trim().min(1, "Name is required").max(255),
  description: optionalText(2000),
});

export const positionSchema = departmentSchema.extend({ departmentId: optionalUuid });

export const workLocationSchema = z.object({
  code: codeSchema,
  name: z.string().trim().min(1, "Name is required").max(255),
  address: optionalText(2000),
  latitude: z.number({ error: "Enter a latitude" }).min(-90).max(90),
  longitude: z.number({ error: "Enter a longitude" }).min(-180).max(180),
  radiusMeters: intIn(10, 100_000),
  isActive: z.boolean(),
});

export const employeeSchema = z
  .object({
    employeeNumber: z.string().trim().min(1, "Employee ID is required").max(50),
    fullName: z.string().trim().min(2, "At least 2 characters").max(255),
    email: z.union([z.literal(""), emailSchema]),
    phone: optionalText(50),
    gender: z.enum(["", "male", "female", "other", "undisclosed"]),
    birthDate: optionalDate,
    address: optionalText(2000),
    emergencyContact: z.object({
      name: optionalText(255),
      phone: optionalText(50),
      relation: optionalText(100),
    }),
    departmentId: optionalUuid,
    positionId: optionalUuid,
    managerId: optionalUuid,
    workLocationIds: z.array(z.string()).max(20),
    primaryWorkLocationId: optionalUuid,
    joinDate: z.string().trim().refine(isCivilDate, "Join date is required (YYYY-MM-DD)"),
    employmentType: z.enum(["permanent", "contract", "part_time"]),
    status: z.enum(["", "active", "inactive", "terminated"]),
    terminationDate: optionalDate,
  })
  .refine(
    (v) => v.primaryWorkLocationId === "" || v.workLocationIds.includes(v.primaryWorkLocationId),
    {
      path: ["primaryWorkLocationId"],
      message: "The primary location must be one of the assigned locations",
    },
  )
  .refine((v) => v.terminationDate === "" || v.terminationDate >= v.joinDate, {
    path: ["terminationDate"],
    message: "Termination date cannot be before the join date",
  });

export const shiftSchema = z.object({
  code: codeSchema,
  name: z.string().trim().min(1, "Name is required").max(255),
  startTime: z.string().regex(HHMM_RE, "Use HH:MM (24h)"),
  endTime: z.string().regex(HHMM_RE, "Use HH:MM (24h)"),
  breakMinutes: intIn(0, 480),
  color: z.union([z.literal(""), z.string().regex(HEX_COLOR_RE, "Use #RRGGBB")]),
  isActive: z.boolean(),
});

export const holidaySchema = z.object({
  date: z.string().refine(isCivilDate, "Use a valid date"),
  name: z.string().trim().min(1, "Name is required").max(255),
});

/** Leave quotas are counted in whole or half days. */
const halfSteps = (v: number) => Number.isInteger(v * 2);

export const leaveTypeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "At least 2 characters")
    .max(30, "At most 30 characters")
    .regex(/^[A-Za-z0-9]+$/, "Letters and digits only"),
  name: z.string().trim().min(1, "Name is required").max(255),
  description: optionalText(1000),
  isPaid: z.boolean(),
  defaultAnnualQuota: z
    .number({ error: "Enter a number of days" })
    .min(0, "Cannot be negative")
    .max(366, "At most 366 days")
    .refine(halfSteps, "Use steps of 0.5 days"),
  requiresAttachment: z.boolean(),
  allowHalfDay: z.boolean(),
  isActive: z.boolean(),
});

export const leaveAllocateSchema = z
  .object({
    employeeId: z.string().min(1, "Pick an employee"),
    leaveTypeId: z.string().min(1, "Pick a leave type"),
    year: intIn(2000, 2100),
    mode: z.enum(["set", "adjust"]),
    days: z.number({ error: "Enter a number of days" }).min(-366).max(366),
    note: z.string().trim().min(2, "A note is required (at least 2 characters)").max(500),
  })
  .refine((v) => v.mode !== "set" || v.days >= 0, {
    path: ["days"],
    message: "An entitlement cannot be negative",
  });

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");

/** HR files a leave request for an employee (POST /leave-requests with employeeId). */
export const leaveOnBehalfSchema = z
  .object({
    employeeId: z.string().min(1, "Pick an employee"),
    leaveTypeId: z.string().min(1, "Pick a leave type"),
    startDate: isoDate,
    endDate: isoDate,
    startHalfDay: z.boolean(),
    endHalfDay: z.boolean(),
    reason: z.string().trim().min(3, "Give a reason (at least 3 characters)").max(1000),
    approve: z.boolean(),
  })
  .refine((v) => v.endDate >= v.startDate, {
    path: ["endDate"],
    message: "The end date cannot be before the start date",
  });

export const leaveAllocateYearSchema = z.object({
  year: intIn(2000, 2100),
  leaveTypeId: optionalUuid,
  departmentId: optionalUuid,
});

/** Overtime rules (FR-6.3); mirrors UpdateRulesInput. Rounding step 0 means no rounding. */
export const overtimeRulesSchema = z
  .object({
    minDurationMinutes: intIn(0, 480),
    maxHoursPerDay: intIn(1, 24),
    maxHoursPerMonth: intIn(1, 744),
    roundingMinutes: z
      .number({ error: "Pick a rounding step" })
      .refine((v) => [0, 15, 30, 60].includes(v), "Choose 0, 15, 30 or 60 minutes"),
    roundingMode: z.enum(["down", "nearest"]),
  })
  .refine((v) => v.maxHoursPerMonth >= v.maxHoursPerDay, {
    path: ["maxHoursPerMonth"],
    message: "The monthly maximum cannot be below the daily maximum",
  });

export const rejectNoteSchema = z.object({
  note: z.string().trim().min(2, "Explain the rejection (at least 2 characters)").max(1000),
});

export const cancelNoteSchema = z.object({
  note: z.string().trim().min(2, "Explain the cancellation (at least 2 characters)").max(1000),
});

export const approveNoteSchema = z.object({ note: z.string().trim().max(1000) });

export const templateSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(255),
    description: optionalText(2000),
    cycleDays: intIn(1, 56),
    days: z
      .array(
        z.object({
          dayIndex: z.number().int().min(0).max(55),
          type: z.enum(["shift", "day_off", "none"]),
          shiftId: z.string(),
        }),
      )
      .max(56),
  })
  .refine((v) => v.days.some((d) => d.type !== "none"), {
    path: ["days"],
    message: "Define at least one day of the cycle",
  })
  .refine((v) => v.days.every((d) => d.type !== "shift" || d.shiftId !== ""), {
    path: ["days"],
    message: "Pick a shift for every shift day",
  });

export const bulkAssignSchema = z
  .object({
    employeeIds: z.array(z.string()).min(1, "Select at least one employee").max(500),
    startDate: z.string().refine(isCivilDate, "Start date is required"),
    endDate: z.string().refine(isCivilDate, "End date is required"),
    weekdays: z.array(z.number().int().min(1).max(7)).max(7),
    type: z.enum(["shift", "day_off", "holiday"]),
    shiftId: z.string(),
    overwrite: z.boolean(),
  })
  .refine((v) => v.endDate >= v.startDate, {
    path: ["endDate"],
    message: "End must be on or after start",
  })
  .refine((v) => v.type !== "shift" || v.shiftId !== "", {
    path: ["shiftId"],
    message: "Pick a shift",
  });

export type SignupValues = z.input<typeof signupSchema>;
export type EmployeeValues = z.infer<typeof employeeSchema>;
export type SettingsValues = z.infer<typeof settingsSchema>;
export type ShiftValues = z.infer<typeof shiftSchema>;
export type OvertimeRulesValues = z.infer<typeof overtimeRulesSchema>;
export type LeaveTypeValues = z.infer<typeof leaveTypeSchema>;
export type LeaveOnBehalfValues = z.infer<typeof leaveOnBehalfSchema>;
export type LeaveAllocateValues = z.infer<typeof leaveAllocateSchema>;
export type LeaveAllocateYearValues = z.infer<typeof leaveAllocateYearSchema>;
export type TemplateValues = z.infer<typeof templateSchema>;
export type BulkAssignValues = z.infer<typeof bulkAssignSchema>;

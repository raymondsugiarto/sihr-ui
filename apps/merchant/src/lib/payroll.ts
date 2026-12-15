/** Helpers and form schemas of the payroll screens (PRD stages 1-2). */
import { z } from "zod";
import { isCivilDate } from "@hr/core/dates";
import type { MessageKey } from "@hr/core/i18n";
import {
  RESERVED_COMPONENT_CODES,
  type ComponentCalc,
  type ComponentKind,
  type RunOutput,
  type RunStatus,
} from "@hr/api/merchant";
import type { Permission } from "./permissions";

// ---- Run status ----

/** The happy path shown by the status stepper; `voided` branches off it. */
export const RUN_STEPS = ["draft", "calculated", "approved", "locked"] as const;

export const RUN_STATUS_LABEL: Record<RunStatus, MessageKey> = {
  draft: "payroll.status.draft",
  calculated: "payroll.status.calculated",
  approved: "payroll.status.approved",
  locked: "payroll.status.locked",
  voided: "payroll.status.voided",
};

export type RunTone = "success" | "warning" | "info" | "destructive" | "secondary" | "outline";

export const RUN_STATUS_TONE: Record<RunStatus, RunTone> = {
  draft: "secondary",
  calculated: "info",
  approved: "warning",
  locked: "success",
  voided: "destructive",
};

/** Index of the status in the stepper, or -1 for a voided run. */
export function stepIndex(status: RunStatus): number {
  return RUN_STEPS.findIndex((s) => s === status);
}

// ---- Run actions ----

export type RunAction = "calculate" | "recalculate" | "approve" | "lock" | "void";

/**
 * The state-changing actions to offer for a run, mirroring the backend transitions and role
 * guards: draft -> calculated (manage), calculated -> recalculate (manage) / approved (approve),
 * approved -> locked (approve), void while draft or calculated (manage) and while approved
 * (approve, tenant_admin only). Locked and voided runs are final.
 */
export function runActions(status: RunStatus, can: (p: Permission) => boolean): RunAction[] {
  const manage = can("payroll.manage");
  const approve = can("payroll.approve");
  const out: RunAction[] = [];
  switch (status) {
    case "draft":
      if (manage) out.push("calculate", "void");
      break;
    case "calculated":
      if (manage) out.push("recalculate");
      if (approve) out.push("approve");
      if (manage) out.push("void");
      break;
    case "approved":
      if (approve) out.push("lock", "void");
      break;
    default:
      break;
  }
  return out;
}

/** The bank transfer file exists for approved and locked runs, and only the admin may fetch it. */
export function canShowBankFile(status: RunStatus, can: (p: Permission) => boolean): boolean {
  return (status === "approved" || status === "locked") && can("payroll.approve");
}

/** Payslips (and so the export) exist once a run has been calculated, voided runs keep theirs. */
export function canExportRun(run: Pick<RunOutput, "status" | "calculatedAt">): boolean {
  return run.calculatedAt !== null || run.status !== "draft";
}

// ---- Periods ----

const PERIOD_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isPeriod(value: string): boolean {
  return PERIOD_RE.test(value);
}

/** "yyyy-MM" of a civil date. */
export function periodOf(date: string): string {
  return date.slice(0, 7);
}

export type PeriodError = "required" | "future";

/** Only the current and past months can be run; `today` is the tenant-local civil date. */
export function validatePeriod(period: string, today: string): PeriodError | null {
  if (!isPeriod(period)) return "required";
  return period > periodOf(today) ? "future" : null;
}

/** Years for the list filter: the current year and the `count - 1` before it (newest first). */
export function filterYears(today: string, count = 5): number[] {
  const y = Number(today.slice(0, 4));
  return Array.from({ length: count }, (_, i) => y - i);
}

// ---- Money helpers ----

/** Parses a plain digits-only amount; null for empty or invalid input. */
export function parseWholeAmount(value: string): number | null {
  const v = value.trim();
  if (!/^\d+$/.test(v)) return null;
  const n = Number(v);
  return Number.isSafeInteger(n) ? n : null;
}

// ---- Form schemas (mirror the backend validate tags; the server stays the authority) ----

const MAX_AMOUNT = 100_000_000_000;
const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || isCivilDate(v), "Use a valid date (YYYY-MM-DD)");
const requiredDate = (message: string) => z.string().trim().refine(isCivilDate, message);
const wholeNumber = (min: number, max: number) =>
  z
    .number({ error: "Enter a number" })
    .int("Whole numbers only")
    .min(min, `At least ${min}`)
    .max(max, `At most ${max}`);

export const componentSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(1, "Code is required")
      .max(30, "At most 30 characters")
      .regex(/^[A-Z0-9_]+$/, "Letters, digits and underscores only")
      .refine((v) => !RESERVED_COMPONENT_CODES.includes(v), "This code is reserved"),
    name: z.string().trim().min(1, "Name is required").max(100, "At most 100 characters"),
    kind: z.enum(["earning", "deduction"]),
    calc: z.enum(["fixed", "percent_of_base"]),
    defaultAmount: z
      .number({ error: "Enter an amount" })
      .int("Whole rupiah only")
      .min(0)
      .max(MAX_AMOUNT),
    defaultPercent: z.number({ error: "Enter a percentage" }).min(0).max(100, "At most 100"),
    taxable: z.boolean(),
    active: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.calc === "fixed" && !(v.defaultAmount > 0))
      ctx.addIssue({ code: "custom", path: ["defaultAmount"], message: "Enter an amount above 0" });
    if (v.calc === "percent_of_base" && !(v.defaultPercent > 0))
      ctx.addIssue({
        code: "custom",
        path: ["defaultPercent"],
        message: "Enter a percentage above 0",
      });
  });
export type ComponentValues = z.infer<typeof componentSchema>;

/** The amount that applies to the other calc mode is always sent as 0. */
export function componentPayload(v: ComponentValues): ComponentValues {
  return v.calc === "fixed" ? { ...v, defaultPercent: 0 } : { ...v, defaultAmount: 0 };
}

export const salarySchema = z.object({
  baseSalary: wholeNumber(1, MAX_AMOUNT),
  effectiveFrom: requiredDate("Pick the date the salary starts"),
  note: z.string().trim().max(255, "At most 255 characters"),
});
export type SalaryValues = z.infer<typeof salarySchema>;

/** Spaces and hyphens are allowed when typing an account number; the backend strips them. */
export function normalizeAccountNumber(value: string): string {
  return value.replace(/[\s-]/g, "");
}

export const bankAccountSchema = z.object({
  bankName: z.string().trim().min(1, "Bank name is required").max(100, "At most 100 characters"),
  bankCode: z.string().trim().max(20, "At most 20 characters"),
  accountNumber: z
    .string()
    .trim()
    .min(1, "Account number is required")
    .refine(
      (v) => /^\d*$/.test(normalizeAccountNumber(v)),
      "Digits only (spaces and hyphens are ignored)",
    )
    .refine((v) => {
      const n = normalizeAccountNumber(v).length;
      return n >= 5 && n <= 20;
    }, "Between 5 and 20 digits"),
  accountHolder: z
    .string()
    .trim()
    .min(1, "Account holder name is required")
    .max(150, "At most 150 characters"),
});
export type BankAccountValues = z.infer<typeof bankAccountSchema>;

export const payItemSchema = z
  .object({
    componentId: z.string().min(1, "Pick a component"),
    /** empty = the component default applies */
    value: z.string().trim(),
    effectiveFrom: requiredDate("Pick the start date"),
    effectiveTo: optionalDate,
  })
  .superRefine((v, ctx) => {
    if (v.effectiveTo && isCivilDate(v.effectiveFrom) && v.effectiveTo < v.effectiveFrom)
      ctx.addIssue({
        code: "custom",
        path: ["effectiveTo"],
        message: "The end date cannot be before the start date",
      });
    if (v.value !== "" && !/^\d+(\.\d+)?$/.test(v.value))
      ctx.addIssue({ code: "custom", path: ["value"], message: "Enter a positive number" });
  });
export type PayItemValues = z.infer<typeof payItemSchema>;

/** Splits the single value field into the amount or percent the component's calc expects. */
export function payItemAmounts(
  calc: ComponentCalc,
  value: string,
): { amount?: number; percent?: number } {
  if (value.trim() === "") return {};
  const n = Number(value);
  return calc === "fixed" ? { amount: Math.round(n) } : { percent: n };
}

export const settingsSchema = z.object({
  payDay: wholeNumber(1, 31),
  workingDayBasis: z.enum(["roster", "fixed"]),
  fixedWorkingDays: wholeNumber(1, 31),
  overtimeDivisor: wholeNumber(1, 744),
  overtimeFirstHourPercent: wholeNumber(100, 1000),
  overtimeNextHourPercent: wholeNumber(100, 1000),
  deductUnpaidLeave: z.boolean(),
  deductAbsent: z.boolean(),
});
export type PayrollSettingsValues = z.infer<typeof settingsSchema>;

export const voidSchema = z.object({
  reason: z.string().trim().min(1, "A reason is required").max(255, "At most 255 characters"),
});
export type VoidValues = z.infer<typeof voidSchema>;

export const KIND_LABEL: Record<ComponentKind, MessageKey> = {
  earning: "payroll.kind.earning",
  deduction: "payroll.kind.deduction",
};
export const CALC_LABEL: Record<ComponentCalc, MessageKey> = {
  fixed: "payroll.calc.fixed",
  percent_of_base: "payroll.calc.percent",
};

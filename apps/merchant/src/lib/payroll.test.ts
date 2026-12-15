import { describe, expect, it } from "vitest";
import type { RunStatus } from "@hr/api/merchant";
import { hasPermission, type Permission } from "./permissions";
import {
  bankAccountSchema,
  canExportRun,
  canShowBankFile,
  normalizeAccountNumber,
  componentPayload,
  componentSchema,
  filterYears,
  payItemAmounts,
  payItemSchema,
  runActions,
  salarySchema,
  settingsSchema,
  stepIndex,
  validatePeriod,
  voidSchema,
} from "./payroll";

const canAs = (role: "tenant_admin" | "hr" | "manager") => (p: Permission) =>
  hasPermission(role, p);

describe("run actions per status and role", () => {
  const matrix: Array<[RunStatus, "tenant_admin" | "hr" | "manager", string[]]> = [
    ["draft", "tenant_admin", ["calculate", "void"]],
    ["draft", "hr", ["calculate", "void"]],
    ["calculated", "tenant_admin", ["recalculate", "approve", "void"]],
    ["calculated", "hr", ["recalculate", "void"]],
    ["approved", "tenant_admin", ["lock", "void"]],
    ["approved", "hr", []],
    ["locked", "tenant_admin", []],
    ["locked", "hr", []],
    ["voided", "tenant_admin", []],
    ["draft", "manager", []],
    ["calculated", "manager", []],
  ];
  for (const [status, role, expected] of matrix) {
    it(`${status} as ${role}`, () => {
      expect(runActions(status, canAs(role))).toEqual(expected);
    });
  }
});

describe("run helpers", () => {
  it("exports once payslips exist", () => {
    expect(canExportRun({ status: "draft", calculatedAt: null })).toBe(false);
    expect(canExportRun({ status: "calculated", calculatedAt: "x" })).toBe(true);
    expect(canExportRun({ status: "voided", calculatedAt: "x" })).toBe(true);
  });

  it("places statuses on the stepper", () => {
    expect(stepIndex("draft")).toBe(0);
    expect(stepIndex("locked")).toBe(3);
    expect(stepIndex("voided")).toBe(-1);
  });

  it("accepts only the current and past months", () => {
    expect(validatePeriod("2026-12", "2026-12-14")).toBeNull();
    expect(validatePeriod("2026-01", "2026-12-14")).toBeNull();
    expect(validatePeriod("2027-01", "2026-12-14")).toBe("future");
    expect(validatePeriod("", "2026-12-14")).toBe("required");
    expect(validatePeriod("2026-13", "2026-12-14")).toBe("required");
  });

  it("lists filter years newest first", () => {
    expect(filterYears("2026-12-14", 3)).toEqual([2026, 2025, 2024]);
  });
});

describe("form schemas", () => {
  const component = {
    code: "meal",
    name: "Meal",
    kind: "earning",
    calc: "fixed",
    defaultAmount: 500000,
    defaultPercent: 0,
    taxable: true,
    active: true,
  };

  it("normalises the component code and rejects reserved ones", () => {
    const ok = componentSchema.parse(component);
    expect(ok.code).toBe("MEAL");
    expect(componentSchema.safeParse({ ...component, code: "base" }).success).toBe(false);
    expect(componentSchema.safeParse({ ...component, code: "has space" }).success).toBe(false);
  });

  it("needs the amount or the percent that matches the calculation", () => {
    expect(componentSchema.safeParse({ ...component, defaultAmount: 0 }).success).toBe(false);
    const pct = { ...component, calc: "percent_of_base", defaultAmount: 0, defaultPercent: 5 };
    expect(componentSchema.safeParse(pct).success).toBe(true);
    expect(componentSchema.safeParse({ ...pct, defaultPercent: 0 }).success).toBe(false);
    expect(componentSchema.safeParse({ ...pct, defaultPercent: 101 }).success).toBe(false);
  });

  it("zeroes the unused amount when sending a component", () => {
    const v = componentSchema.parse({ ...component, defaultPercent: 7 });
    expect(componentPayload(v).defaultPercent).toBe(0);
    const p = componentSchema.parse({
      ...component,
      calc: "percent_of_base",
      defaultAmount: 9,
      defaultPercent: 7,
    });
    expect(componentPayload(p).defaultAmount).toBe(0);
  });

  it("validates salary, pay item, settings and void forms", () => {
    expect(
      salarySchema.safeParse({ baseSalary: 0, effectiveFrom: "2026-12-01", note: "" }).success,
    ).toBe(false);
    expect(
      salarySchema.safeParse({ baseSalary: 8000000, effectiveFrom: "2026-12-01", note: "" })
        .success,
    ).toBe(true);
    expect(
      payItemSchema.safeParse({
        componentId: "c1",
        value: "",
        effectiveFrom: "2026-12-01",
        effectiveTo: "2026-11-01",
      }).success,
    ).toBe(false);
    expect(payItemAmounts("fixed", "")).toEqual({});
    expect(payItemAmounts("fixed", "150000")).toEqual({ amount: 150000 });
    expect(payItemAmounts("percent_of_base", "2.5")).toEqual({ percent: 2.5 });
    const settings = {
      payDay: 25,
      workingDayBasis: "roster",
      fixedWorkingDays: 22,
      overtimeDivisor: 173,
      overtimeFirstHourPercent: 150,
      overtimeNextHourPercent: 200,
      deductUnpaidLeave: true,
      deductAbsent: false,
    };
    expect(settingsSchema.safeParse(settings).success).toBe(true);
    expect(settingsSchema.safeParse({ ...settings, payDay: 32 }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...settings, overtimeFirstHourPercent: 99 }).success).toBe(
      false,
    );
    expect(voidSchema.safeParse({ reason: "  " }).success).toBe(false);
  });
});

describe("bank account schema", () => {
  const ok = {
    bankName: "BCA",
    bankCode: "",
    accountNumber: "123-456 7890",
    accountHolder: "Budi",
  };
  it("accepts digits with spaces and hyphens, 5-20 long once stripped", () => {
    expect(bankAccountSchema.safeParse(ok).success).toBe(true);
    expect(normalizeAccountNumber("123-456 7890")).toBe("1234567890");
    expect(bankAccountSchema.safeParse({ ...ok, accountNumber: "1234" }).success).toBe(false);
    expect(bankAccountSchema.safeParse({ ...ok, accountNumber: "1".repeat(21) }).success).toBe(
      false,
    );
    expect(bankAccountSchema.safeParse({ ...ok, accountNumber: "12a45" }).success).toBe(false);
  });
  it("enforces the required fields and max lengths", () => {
    expect(bankAccountSchema.safeParse({ ...ok, bankName: " " }).success).toBe(false);
    expect(bankAccountSchema.safeParse({ ...ok, bankName: "x".repeat(101) }).success).toBe(false);
    expect(bankAccountSchema.safeParse({ ...ok, bankCode: "x".repeat(21) }).success).toBe(false);
    expect(bankAccountSchema.safeParse({ ...ok, accountHolder: "" }).success).toBe(false);
    expect(bankAccountSchema.safeParse({ ...ok, accountHolder: "x".repeat(151) }).success).toBe(
      false,
    );
  });
});

describe("bank transfer file visibility", () => {
  it("needs payroll.approve and an approved or locked run", () => {
    expect(canShowBankFile("approved", canAs("tenant_admin"))).toBe(true);
    expect(canShowBankFile("locked", canAs("tenant_admin"))).toBe(true);
    expect(canShowBankFile("approved", canAs("hr"))).toBe(false);
    expect(canShowBankFile("calculated", canAs("tenant_admin"))).toBe(false);
    expect(canShowBankFile("draft", canAs("tenant_admin"))).toBe(false);
    expect(canShowBankFile("voided", canAs("tenant_admin"))).toBe(false);
  });
});

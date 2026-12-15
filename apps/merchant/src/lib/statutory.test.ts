import { describe, expect, it } from "vitest";
import { hasPermission } from "./permissions";
import {
  approveBlocked,
  blockingWarnings,
  bracketsPayload,
  bracketsSchema,
  bracketsToValues,
  digitsOnly,
  isBlockingWarning,
  isFirstOfMonth,
  rateSchema,
  taxProfileSchema,
  validateTerImportInput,
  warningTextKey,
} from "./statutory";

const warning = (code: string) => ({
  employeeId: "",
  employeeNumber: "",
  employeeName: "",
  code,
  message: code,
});

describe("statutory warnings", () => {
  it("treats the three table/rule codes as blocking", () => {
    for (const c of ["tax_table_missing", "rules_unconfirmed", "rates_missing"])
      expect(isBlockingWarning(c)).toBe(true);
    for (const c of ["tax_overpaid", "tax_profile_missing", "ytd_incomplete", "no_salary"])
      expect(isBlockingWarning(c)).toBe(false);
  });

  it("blocks approval only while a blocking warning exists", () => {
    expect(approveBlocked({ warnings: [] })).toBe(false);
    expect(approveBlocked({ warnings: [warning("tax_overpaid"), warning("no_salary")] })).toBe(
      false,
    );
    const run = { warnings: [warning("tax_overpaid"), warning("rules_unconfirmed")] };
    expect(approveBlocked(run)).toBe(true);
    expect(blockingWarnings(run)).toHaveLength(1);
  });

  it("has human text for statutory codes only", () => {
    expect(warningTextKey("rates_missing")).toBe("payroll.warning.code.rates_missing");
    expect(warningTextKey("ytd_incomplete")).toBe("payroll.warning.code.ytd_incomplete");
    expect(warningTextKey("no_salary")).toBeNull();
  });
});

describe("statutory permission matrix", () => {
  it("lets hr read but only the tenant admin write", () => {
    expect(hasPermission("tenant_admin", "payroll.read")).toBe(true);
    expect(hasPermission("hr", "payroll.read")).toBe(true);
    expect(hasPermission("tenant_admin", "payroll.approve")).toBe(true);
    expect(hasPermission("hr", "payroll.approve")).toBe(false);
    expect(hasPermission("manager", "payroll.read")).toBe(false);
    expect(hasPermission("manager", "payroll.approve")).toBe(false);
  });
});

describe("statutory forms", () => {
  it("requires effective dates on the 1st of a month", () => {
    expect(isFirstOfMonth("2026-01-01")).toBe(true);
    expect(isFirstOfMonth("2026-01-15")).toBe(false);
    expect(isFirstOfMonth("2026-02-30")).toBe(false);
    const ok = {
      program: "jht",
      effectiveFrom: "2026-01-01",
      employeePercent: 2,
      employerPercent: 3.7,
      wageCap: 0,
      note: "",
    };
    expect(rateSchema.safeParse(ok).success).toBe(true);
    expect(rateSchema.safeParse({ ...ok, effectiveFrom: "2026-01-02" }).success).toBe(false);
    expect(rateSchema.safeParse({ ...ok, employeePercent: 101 }).success).toBe(false);
  });

  it("validates the tax number: digits only, 15 or 16 long, optional", () => {
    const base = {
      ptkpStatus: "TK/0",
      taxNumber: "",
      taxEnabled: true,
      bpjsKesehatan: true,
      bpjsJht: true,
      bpjsJp: true,
    };
    expect(taxProfileSchema.safeParse(base).success).toBe(true);
    expect(taxProfileSchema.safeParse({ ...base, taxNumber: "123456789012345" }).success).toBe(
      true,
    );
    expect(taxProfileSchema.safeParse({ ...base, taxNumber: "1234567890123456" }).success).toBe(
      true,
    );
    expect(taxProfileSchema.safeParse({ ...base, taxNumber: "12345" }).success).toBe(false);
    expect(taxProfileSchema.safeParse({ ...base, taxNumber: "12345678901234a" }).success).toBe(
      false,
    );
    expect(taxProfileSchema.safeParse({ ...base, ptkpStatus: "X/9" }).success).toBe(false);
    expect(digitsOnly("12-34 ab56")).toBe("123456");
  });

  it("round-trips brackets and only lets the last one be open ended", () => {
    const values = bracketsToValues("2026-01-01", [
      { lowerBound: 0, upperBound: 60000000, ratePercent: 5 },
      { lowerBound: 60000000, upperBound: null, ratePercent: 15 },
    ]);
    expect(bracketsSchema.safeParse(values).success).toBe(true);
    expect(bracketsPayload(values).brackets[1]).toEqual({
      lowerBound: 60000000,
      upperBound: null,
      ratePercent: 15,
    });
    const open = {
      ...values,
      brackets: [{ ...values.brackets[0]!, upperBound: "" }, values.brackets[1]!],
    };
    expect(bracketsSchema.safeParse(open).success).toBe(false);
    const inverted = {
      ...values,
      brackets: [{ ...values.brackets[0]!, upperBound: "0" }, values.brackets[1]!],
    };
    expect(bracketsSchema.safeParse(inverted).success).toBe(false);
  });

  it("needs a file and a 1st-of-month date before a TER import", () => {
    const file = new File(["x"], "ter.csv");
    expect(validateTerImportInput(null, "2026-01-01")).toBe("file");
    expect(validateTerImportInput(file, "2026-01-10")).toBe("date");
    expect(validateTerImportInput(file, "2026-01-01")).toBeNull();
  });
});

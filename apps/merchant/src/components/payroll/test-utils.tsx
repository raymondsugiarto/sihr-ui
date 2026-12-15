import type {
  BankAccountOutput,
  PayslipOutput,
  RunOutput,
  RunStatus,
  TaxProfileOutput,
} from "@hr/api/merchant";

export function envelope(data: unknown, status = 200, message = "boom") {
  return new Response(
    JSON.stringify({
      code: status === 200 ? "SUCCESS" : status === 409 ? "CONFLICT" : "INTERNAL_ERROR",
      message,
      errors: [],
      data,
      timestamp: "",
    }),
    { status, headers: { "Content-Type": "application/json" } },
  );
}

export function run(status: RunStatus, over: Partial<RunOutput> = {}): RunOutput {
  return {
    id: "r1",
    period: "2026-11",
    status,
    employeeCount: 12,
    grossTotal: 120000000,
    deductionTotal: 4500000,
    netTotal: 115500000,
    employerCostTotal: 0,
    statutoryApplied: false,
    warningCount: 0,
    warnings: [],
    calculatedAt: status === "draft" ? null : "2026-12-01T03:00:00Z",
    approvedAt: null,
    lockedAt: null,
    voidedAt: null,
    voidReason: "",
    createdAt: "2026-12-01T02:00:00Z",
    updatedAt: "2026-12-01T03:00:00Z",
    ...over,
  };
}

export const payslip: PayslipOutput = {
  id: "s1",
  runId: "r1",
  employeeId: "e1",
  employeeNumber: "E001",
  employeeName: "Budi Santoso",
  period: "2026-11",
  baseSalary: 8000000,
  basePay: 8000000,
  overtimePay: 200000,
  gross: 9200000,
  totalDeductions: 300000,
  net: 8900000,
  employerCostTotal: 0,
  floored: false,
  warnings: [],
  employedDays: 30,
  periodDays: 30,
  workingDayBasis: 22,
  overtimeMinutes: 150,
  unpaidLeaveDays: 1,
  absentDays: 0,
  employerCosts: [],
  statutorySnapshot: null,
  lines: [
    {
      code: "BASE",
      name: "Base pay",
      kind: "earning",
      source: "base",
      amount: 8000000,
      taxable: true,
    },
    {
      code: "MEAL",
      name: "Meal allowance",
      kind: "earning",
      source: "item",
      amount: 1000000,
      taxable: false,
    },
    {
      code: "UNPAID_LEAVE",
      name: "Unpaid leave",
      kind: "deduction",
      source: "leave",
      amount: 300000,
      taxable: false,
    },
  ],
};

export function bankAccount(over: Partial<BankAccountOutput> = {}): BankAccountOutput {
  return {
    employeeId: "e1",
    employeeNumber: "E001",
    employeeName: "Budi Santoso",
    configured: true,
    bankName: "BCA",
    bankCode: "014",
    accountNumber: "1234567890",
    accountNumberMasked: "******7890",
    accountHolder: "Budi Santoso",
    updatedAt: "2026-12-01T03:00:00Z",
    ...over,
  };
}

/** A 422 with per-field errors, as the backend sends them. */
export function validationError(errors: { field: string; message: string }[]) {
  return new Response(
    JSON.stringify({
      code: "VALIDATION_ERROR",
      message: "validation failed",
      errors,
      data: null,
      timestamp: "",
    }),
    { status: 422, headers: { "Content-Type": "application/json" } },
  );
}

export function taxProfile(over: Partial<TaxProfileOutput> = {}): TaxProfileOutput {
  return {
    employeeId: "e1",
    employeeNumber: "E001",
    employeeName: "Budi Santoso",
    configured: true,
    ptkpStatus: "K/1",
    terCategory: "B",
    taxNumber: "1234567890123456",
    taxNumberMasked: "************3456",
    hasTaxNumber: true,
    taxEnabled: true,
    bpjsKesehatan: true,
    bpjsJht: true,
    bpjsJp: false,
    updatedAt: "2026-12-01T03:00:00Z",
    ...over,
  };
}

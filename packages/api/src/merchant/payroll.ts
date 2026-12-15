/**
 * module/payroll (web side): pay setup and pay runs (PRD stages 1-2). Everything here is for
 * tenant_admin and hr only; amounts are whole rupiah, dates `yyyy-MM-dd`, periods `yyyy-MM`.
 */
import { seg, unwrap, type ApiClient, type DownloadResult } from "../core/client";
import type { ExportFormat, ListOutput, PaginationInput } from "../core/types";
import { createStatutoryApi } from "./payroll-statutory";

// ---- Settings ----

export const WORKING_DAY_BASES = ["roster", "fixed"] as const;
export type WorkingDayBasis = (typeof WORKING_DAY_BASES)[number];

/** PUT /payroll/settings (full body). */
export interface PayrollSettingsInput {
  /** 1-31 */
  payDay: number;
  workingDayBasis: WorkingDayBasis;
  /** 1-31 */
  fixedWorkingDays: number;
  /** 1-744 */
  overtimeDivisor: number;
  /** 100-1000 */
  overtimeFirstHourPercent: number;
  /** 100-1000 */
  overtimeNextHourPercent: number;
  deductUnpaidLeave: boolean;
  deductAbsent: boolean;
}

export interface PayrollSettingsOutput extends PayrollSettingsInput {
  /** true while nothing has been saved */
  isDefault: boolean;
}

// ---- Components ----

export const COMPONENT_KINDS = ["earning", "deduction"] as const;
export type ComponentKind = (typeof COMPONENT_KINDS)[number];
export const COMPONENT_CALCS = ["fixed", "percent_of_base"] as const;
export type ComponentCalc = (typeof COMPONENT_CALCS)[number];

/** Codes the calculation owns; the backend refuses them for custom components. */
export const RESERVED_COMPONENT_CODES: readonly string[] = [
  "BASE",
  "OVERTIME",
  "UNPAID_LEAVE",
  "ABSENT",
];

/** GET /payroll/components */
export interface ListComponentsInput extends PaginationInput {
  search?: string;
  kind?: ComponentKind;
  active?: boolean;
}

/** POST / PUT /payroll/components (fixed: amount > 0 and percent 0; percent_of_base: reverse). */
export interface ComponentInput {
  code: string;
  name: string;
  kind: ComponentKind;
  calc: ComponentCalc;
  defaultAmount: number;
  defaultPercent: number;
  taxable: boolean;
  active: boolean;
}

export interface ComponentOutput extends ComponentInput {
  id: string;
  createdAt: string;
  updatedAt: string;
}

// ---- Salary ----

export interface SalaryEntryOutput {
  id: string;
  baseSalary: number;
  effectiveFrom: string;
  note: string;
  createdBy: string;
  createdAt: string;
}

/** GET /payroll/employees/{employeeId}/salary; `current` is null before the first entry. */
export interface SalaryOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  asOf: string;
  current: SalaryEntryOutput | null;
  /** latest first */
  history: SalaryEntryOutput[];
}

/** PUT /payroll/employees/{employeeId}/salary: a new date appends, the same date corrects. */
export interface SetSalaryInput {
  baseSalary: number;
  effectiveFrom: string;
  note?: string;
}

// ---- Pay items ----

export interface PayItemOutput {
  id: string;
  employeeId: string;
  componentId: string;
  componentCode: string;
  componentName: string;
  kind: ComponentKind;
  calc: ComponentCalc;
  amount: number | null;
  percent: number | null;
  effectiveAmount: number;
  effectivePercent: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  createdAt: string;
  updatedAt: string;
}

/** POST /payroll/employees/{employeeId}/pay-items. */
export interface CreatePayItemInput {
  componentId: string;
  /** fixed components only (the component default applies when omitted) */
  amount?: number;
  /** percent_of_base components only */
  percent?: number;
  effectiveFrom: string;
  effectiveTo?: string;
}

/** PUT .../pay-items/{id} (the component cannot change). */
export type UpdatePayItemInput = Omit<CreatePayItemInput, "componentId">;

// ---- Runs ----

export const RUN_STATUSES = ["draft", "calculated", "approved", "locked", "voided"] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

export interface RunWarningOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  code: string;
  message: string;
}

export interface RunOutput {
  id: string;
  /** yyyy-MM */
  period: string;
  status: RunStatus;
  employeeCount: number;
  grossTotal: number;
  deductionTotal: number;
  netTotal: number;
  /** employer BPJS cost (not part of net) */
  employerCostTotal: number;
  /** statutory BPJS / PPh 21 lines were calculated for this run */
  statutoryApplied: boolean;
  warningCount: number;
  warnings: RunWarningOutput[];
  /** instants (RFC 3339), null until reached */
  calculatedAt: string | null;
  approvedAt: string | null;
  lockedAt: string | null;
  voidedAt: string | null;
  voidReason: string;
  createdAt: string;
  updatedAt: string;
}

/** GET /payroll/runs */
export interface ListRunsInput extends PaginationInput {
  status?: RunStatus;
  year?: number;
}

// ---- Payslips ----

export interface PayslipSummaryOutput {
  id: string;
  runId: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  period: string;
  baseSalary: number;
  basePay: number;
  overtimePay: number;
  gross: number;
  totalDeductions: number;
  net: number;
  employerCostTotal: number;
  /** net was raised to 0 because the deductions exceeded the gross */
  floored: boolean;
  warnings: string[];
}

export type PayslipLineKind = ComponentKind | "employer_cost";

export interface PayslipLineOutput {
  code: string;
  name: string;
  kind: PayslipLineKind;
  source: string;
  amount: number;
  taxable: boolean;
}

export interface PayslipOutput extends PayslipSummaryOutput {
  employedDays: number;
  periodDays: number;
  /** working days the daily rate was divided by */
  workingDayBasis: number;
  overtimeMinutes: number;
  unpaidLeaveDays: number;
  absentDays: number;
  lines: PayslipLineOutput[];
  /** employer BPJS contributions (kind employer_cost); not part of gross, deductions or net */
  employerCosts: PayslipLineOutput[];
  /** rule versions used (JSON), null when statutory calculation was off */
  statutorySnapshot: unknown;
}

/** GET /payroll/runs/{id}/payslips */
export interface ListPayslipsInput extends PaginationInput {
  search?: string;
}

// ---- Bank account and bank transfer file ----

/** GET / PUT /payroll/employees/{employeeId}/bank-account; `configured` false = empty fields. */
export interface BankAccountOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  configured: boolean;
  bankName: string;
  bankCode: string;
  /** full number: only show it where the user edits it */
  accountNumber: string;
  accountNumberMasked: string;
  accountHolder: string;
  updatedAt: string | null;
}

/** PUT body: accountNumber digits only after stripping spaces/hyphens, 5-20. */
export interface SetBankAccountInput {
  /** required, max 100 */
  bankName: string;
  /** max 20 */
  bankCode?: string;
  accountNumber: string;
  /** required, max 150 */
  accountHolder: string;
}

export const BANK_FILE_MISSING_REASONS = ["no_bank_account", "zero_net"] as const;
export type BankFileMissingReason = (typeof BANK_FILE_MISSING_REASONS)[number];

export interface BankFileMissingOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  reason: BankFileMissingReason;
}

/** GET /payroll/runs/{id}/bank-file/summary (tenant_admin only). */
export interface BankFileSummaryOutput {
  runId: string;
  period: string;
  includedCount: number;
  /** whole rupiah */
  total: number;
  /** employees left out of the file */
  missing: BankFileMissingOutput[];
}

export function createPayrollApi(c: ApiClient) {
  const employee = (id: string) => `/payroll/employees/${seg(id)}`;
  const run = (id: string) => `/payroll/runs/${seg(id)}`;
  return {
    ...createStatutoryApi(c),
    // ---- Settings ----
    async getSettings(signal?: AbortSignal): Promise<PayrollSettingsOutput> {
      return unwrap(await c.get<PayrollSettingsOutput>("/payroll/settings", { signal }));
    },
    async updateSettings(input: PayrollSettingsInput): Promise<PayrollSettingsOutput> {
      return unwrap(await c.put<PayrollSettingsOutput>("/payroll/settings", input));
    },

    // ---- Components ----
    async listComponents(
      input: ListComponentsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<ComponentOutput>> {
      return unwrap(
        await c.get<ListOutput<ComponentOutput>>("/payroll/components", {
          query: { ...input },
          signal,
        }),
      );
    },
    async createComponent(input: ComponentInput): Promise<ComponentOutput> {
      return unwrap(await c.post<ComponentOutput>("/payroll/components", input));
    },
    async updateComponent(id: string, input: ComponentInput): Promise<ComponentOutput> {
      return unwrap(await c.put<ComponentOutput>(`/payroll/components/${seg(id)}`, input));
    },
    /** Soft delete; 409 while employees use the component (deactivate it instead). */
    async removeComponent(id: string): Promise<void> {
      await c.delete(`/payroll/components/${seg(id)}`);
    },

    // ---- Salary ----
    async getSalary(
      employeeId: string,
      asOf?: string,
      signal?: AbortSignal,
    ): Promise<SalaryOutput> {
      return unwrap(
        await c.get<SalaryOutput>(`${employee(employeeId)}/salary`, { query: { asOf }, signal }),
      );
    },
    async setSalary(employeeId: string, input: SetSalaryInput): Promise<SalaryOutput> {
      return unwrap(await c.put<SalaryOutput>(`${employee(employeeId)}/salary`, input));
    },

    // ---- Pay items ----
    async listPayItems(employeeId: string, signal?: AbortSignal): Promise<PayItemOutput[]> {
      const res = unwrap(
        await c.get<{ items: PayItemOutput[] }>(`${employee(employeeId)}/pay-items`, { signal }),
      );
      return res.items;
    },
    async createPayItem(employeeId: string, input: CreatePayItemInput): Promise<PayItemOutput> {
      return unwrap(await c.post<PayItemOutput>(`${employee(employeeId)}/pay-items`, input));
    },
    async updatePayItem(
      employeeId: string,
      id: string,
      input: UpdatePayItemInput,
    ): Promise<PayItemOutput> {
      return unwrap(
        await c.put<PayItemOutput>(`${employee(employeeId)}/pay-items/${seg(id)}`, input),
      );
    },
    async removePayItem(employeeId: string, id: string): Promise<void> {
      await c.delete(`${employee(employeeId)}/pay-items/${seg(id)}`);
    },

    // ---- Runs ----
    async createRun(period: string): Promise<RunOutput> {
      return unwrap(await c.post<RunOutput>("/payroll/runs", { period }));
    },
    async listRuns(
      input: ListRunsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<RunOutput>> {
      return unwrap(
        await c.get<ListOutput<RunOutput>>("/payroll/runs", { query: { ...input }, signal }),
      );
    },
    async getRun(id: string, signal?: AbortSignal): Promise<RunOutput> {
      return unwrap(await c.get<RunOutput>(run(id), { signal }));
    },
    /** draft -> calculated; also recalculates a calculated run. */
    async calculateRun(id: string): Promise<RunOutput> {
      return unwrap(await c.post<RunOutput>(`${run(id)}/calculate`));
    },
    /** calculated -> approved (tenant_admin only). */
    async approveRun(id: string): Promise<RunOutput> {
      return unwrap(await c.post<RunOutput>(`${run(id)}/approve`));
    },
    /** approved -> locked, final (tenant_admin only). */
    async lockRun(id: string): Promise<RunOutput> {
      return unwrap(await c.post<RunOutput>(`${run(id)}/lock`));
    },
    async voidRun(id: string, reason: string): Promise<RunOutput> {
      return unwrap(await c.post<RunOutput>(`${run(id)}/void`, { reason }));
    },

    // ---- Payslips and export ----
    async listPayslips(
      runId: string,
      input: ListPayslipsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<PayslipSummaryOutput>> {
      return unwrap(
        await c.get<ListOutput<PayslipSummaryOutput>>(`${run(runId)}/payslips`, {
          query: { ...input },
          signal,
        }),
      );
    },
    async getPayslip(runId: string, id: string, signal?: AbortSignal): Promise<PayslipOutput> {
      return unwrap(await c.get<PayslipOutput>(`${run(runId)}/payslips/${seg(id)}`, { signal }));
    },
    /** Payslip PDF (tenant_admin and hr). */
    downloadPayslipPdf(runId: string, payslipId: string): Promise<DownloadResult> {
      return c.download(`${run(runId)}/payslips/${seg(payslipId)}/pdf`);
    },

    // ---- Bank account ----
    async getBankAccount(employeeId: string, signal?: AbortSignal): Promise<BankAccountOutput> {
      return unwrap(
        await c.get<BankAccountOutput>(`${employee(employeeId)}/bank-account`, { signal }),
      );
    },
    async setBankAccount(
      employeeId: string,
      input: SetBankAccountInput,
    ): Promise<BankAccountOutput> {
      return unwrap(await c.put<BankAccountOutput>(`${employee(employeeId)}/bank-account`, input));
    },

    // ---- Bank transfer file (tenant_admin only; approved or locked runs, else 409) ----
    async getBankFileSummary(runId: string, signal?: AbortSignal): Promise<BankFileSummaryOutput> {
      return unwrap(
        await c.get<BankFileSummaryOutput>(`${run(runId)}/bank-file/summary`, { signal }),
      );
    },
    downloadBankFile(runId: string): Promise<DownloadResult> {
      return c.download(`${run(runId)}/bank-file`, { query: { format: "csv" } });
    },

    exportRun(runId: string, format: ExportFormat = "csv"): Promise<DownloadResult> {
      return c.download(`${run(runId)}/export`, { query: { format } });
    },
  };
}

/**
 * module/payroll stage 4 (web side): statutory BPJS + PPh 21 rules, TER import and tax profiles.
 * Reads need payroll.read (tenant_admin, hr); every write needs payroll.approve (tenant_admin).
 * Amounts are whole rupiah. NOT tax advice: the defaults must be verified before the first payroll.
 */
import { seg, unwrap, type ApiClient, type DownloadResult } from "../core/client";

// ---- Settings ----

export const JKK_RISK_CLASSES = [0.24, 0.54, 0.89, 1.27, 1.74] as const;

/** PUT /payroll/statutory/settings (full body). */
export interface StatutorySettingsInput {
  statutoryEnabled: boolean;
  /** one of the jkkRiskClasses */
  jkkRatePercent: number;
  includeEmployerBpjsAsTaxable: boolean;
  nonNpwpSurchargeEnabled: boolean;
  /** 0-100 */
  nonNpwpSurchargePercent?: number;
  /** 0-100 */
  biayaJabatanPercent?: number;
  biayaJabatanMonthlyCap?: number;
  /** null clears the floor */
  umkFloor?: number | null;
}

export interface StatutorySettingsOutput {
  statutoryEnabled: boolean;
  jkkRatePercent: number;
  jkkRiskClasses: number[];
  includeEmployerBpjsAsTaxable: boolean;
  nonNpwpSurchargeEnabled: boolean;
  nonNpwpSurchargePercent: number;
  biayaJabatanPercent: number;
  biayaJabatanMonthlyCap: number;
  umkFloor: number | null;
  needsVerification: boolean;
  confirmedBy: string;
  confirmedAt: string | null;
  /** any rule row (settings, rates, brackets, PTKP, TER) is unconfirmed */
  rulesNeedVerification: boolean;
  disclaimer: string;
}

// ---- Rates ----

export const BPJS_PROGRAMS = ["kes", "jht", "jp", "jkm"] as const;
export type BpjsProgram = (typeof BPJS_PROGRAMS)[number];

/** PUT /payroll/statutory/rates; effectiveFrom is the 1st of a month. */
export interface SetStatutoryRateInput {
  program: BpjsProgram;
  effectiveFrom: string;
  employeePercent: number;
  employerPercent: number;
  /** 0 = no cap */
  wageCap: number;
  note: string;
}

export interface RuleVerification {
  needsVerification: boolean;
  confirmedBy: string;
  confirmedAt: string | null;
  /** the version that applies today */
  inForce: boolean;
}

export interface StatutoryRateOutput extends RuleVerification {
  id: string;
  program: BpjsProgram;
  effectiveFrom: string;
  employeePercent: number;
  employerPercent: number;
  wageCap: number;
  note: string;
}

export interface StatutoryRatesOutput {
  items: StatutoryRateOutput[];
  disclaimer: string;
}

// ---- Brackets and PTKP ----

export interface BracketInput {
  lowerBound: number;
  /** null on the last bracket */
  upperBound: number | null;
  ratePercent: number;
}

export interface SetStatutoryBracketsInput {
  effectiveFrom: string;
  /** 1-20 */
  brackets: BracketInput[];
}

export interface BracketVersionOutput extends RuleVerification {
  effectiveFrom: string;
  brackets: BracketInput[];
}

export interface StatutoryBracketsOutput {
  items: BracketVersionOutput[];
  disclaimer: string;
}

export const PTKP_STATUSES = ["TK/0", "TK/1", "TK/2", "TK/3", "K/0", "K/1", "K/2", "K/3"] as const;
export type PtkpStatus = (typeof PTKP_STATUSES)[number];

export interface PtkpValueInput {
  status: PtkpStatus;
  annualAmount: number;
}

/** PUT /payroll/statutory/ptkp: a whole version, all eight statuses. */
export interface SetStatutoryPtkpInput {
  effectiveFrom: string;
  values: PtkpValueInput[];
}

export type TerCategory = "A" | "B" | "C";
export const TER_CATEGORIES: readonly TerCategory[] = ["A", "B", "C"];

export interface PtkpValueOutput extends PtkpValueInput {
  terCategory: TerCategory;
}

export interface PtkpVersionOutput extends RuleVerification {
  effectiveFrom: string;
  values: PtkpValueOutput[];
}

export interface StatutoryPtkpOutput {
  items: PtkpVersionOutput[];
  disclaimer: string;
}

// ---- TER ----

export interface TerVersionOutput extends RuleVerification {
  category: TerCategory;
  effectiveFrom: string;
  brackets: BracketInput[];
}

export interface StatutoryTerOutput {
  items: TerVersionOutput[];
  /** categories without any table in force today (PPh 21 cannot be calculated for them) */
  missingCategories: TerCategory[];
  disclaimer: string;
}

/** POST /payroll/statutory/ter/import: the CSV file (columns category,lowerBound,upperBound,ratePercent). */
export interface ImportTerInput {
  effectiveFrom: string;
  file: Blob;
}

export interface TerImportCategoryOutput {
  category: TerCategory;
  rowCount: number;
  firstRatePercent: number;
  lastRatePercent: number;
  lastLowerBound: number;
  /** a table with the same category and effectiveFrom exists and will be replaced */
  replaces: boolean;
}

export interface TerImportErrorOutput {
  /** CSV line, header = 1 */
  line: number;
  field: string;
  message: string;
}

export interface TerImportOutput {
  dryRun: boolean;
  valid: boolean;
  imported: boolean;
  effectiveFrom: string;
  rowCount: number;
  categories: TerImportCategoryOutput[];
  errors: TerImportErrorOutput[];
}

// ---- Confirm ----

export interface RuleVersionOutput {
  type: "setting" | "rate" | "bracket" | "ptkp" | "ter";
  key: string;
  effectiveFrom: string;
}

export interface ConfirmStatutoryOutput {
  confirmedBy: string;
  confirmedAt: string;
  ruleCount: number;
  ruleVersions: RuleVersionOutput[];
}

// ---- Tax profile ----

/** PUT /payroll/employees/{employeeId}/tax-profile (tenant_admin). */
export interface SetTaxProfileInput {
  ptkpStatus: PtkpStatus;
  /** NPWP or NIK, 15-16 digits; optional (empty keeps none) */
  taxNumber: string;
  taxEnabled: boolean;
  bpjsKesehatan: boolean;
  bpjsJht: boolean;
  bpjsJp: boolean;
}

/** `configured` false = nothing saved yet; `taxNumber` is empty for hr (they see the masked one). */
export interface TaxProfileOutput {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  configured: boolean;
  ptkpStatus: PtkpStatus | "";
  terCategory: TerCategory | "";
  taxNumber: string;
  taxNumberMasked: string;
  hasTaxNumber: boolean;
  taxEnabled: boolean;
  bpjsKesehatan: boolean;
  bpjsJht: boolean;
  bpjsJp: boolean;
  updatedAt: string | null;
}

export function createStatutoryApi(c: ApiClient) {
  const s = "/payroll/statutory";
  const employee = (id: string) => `/payroll/employees/${seg(id)}`;
  return {
    async getStatutorySettings(signal?: AbortSignal): Promise<StatutorySettingsOutput> {
      return unwrap(await c.get<StatutorySettingsOutput>(`${s}/settings`, { signal }));
    },
    async updateStatutorySettings(input: StatutorySettingsInput): Promise<StatutorySettingsOutput> {
      return unwrap(await c.put<StatutorySettingsOutput>(`${s}/settings`, input));
    },

    async listStatutoryRates(signal?: AbortSignal): Promise<StatutoryRatesOutput> {
      return unwrap(await c.get<StatutoryRatesOutput>(`${s}/rates`, { signal }));
    },
    async setStatutoryRate(input: SetStatutoryRateInput): Promise<StatutoryRateOutput> {
      return unwrap(await c.put<StatutoryRateOutput>(`${s}/rates`, input));
    },

    async listStatutoryBrackets(signal?: AbortSignal): Promise<StatutoryBracketsOutput> {
      return unwrap(await c.get<StatutoryBracketsOutput>(`${s}/brackets`, { signal }));
    },
    async setStatutoryBrackets(input: SetStatutoryBracketsInput): Promise<BracketVersionOutput> {
      return unwrap(await c.put<BracketVersionOutput>(`${s}/brackets`, input));
    },

    async listStatutoryPtkp(signal?: AbortSignal): Promise<StatutoryPtkpOutput> {
      return unwrap(await c.get<StatutoryPtkpOutput>(`${s}/ptkp`, { signal }));
    },
    async setStatutoryPtkp(input: SetStatutoryPtkpInput): Promise<PtkpVersionOutput> {
      return unwrap(await c.put<PtkpVersionOutput>(`${s}/ptkp`, input));
    },

    async getStatutoryTer(
      category?: TerCategory,
      signal?: AbortSignal,
    ): Promise<StatutoryTerOutput> {
      return unwrap(await c.get<StatutoryTerOutput>(`${s}/ter`, { query: { category }, signal }));
    },
    /** Multipart upload; `dryRun` true validates and previews without saving. */
    async importStatutoryTer(input: ImportTerInput, dryRun: boolean): Promise<TerImportOutput> {
      const form = new FormData();
      form.append("file", input.file, "ter.csv");
      form.append("effectiveFrom", input.effectiveFrom);
      return unwrap(await c.post<TerImportOutput>(`${s}/ter/import`, form, { query: { dryRun } }));
    },

    async confirmStatutory(note?: string): Promise<ConfirmStatutoryOutput> {
      return unwrap(await c.post<ConfirmStatutoryOutput>(`${s}/confirm`, note ? { note } : {}));
    },

    async getTaxProfile(employeeId: string, signal?: AbortSignal): Promise<TaxProfileOutput> {
      return unwrap(
        await c.get<TaxProfileOutput>(`${employee(employeeId)}/tax-profile`, { signal }),
      );
    },
    async setTaxProfile(employeeId: string, input: SetTaxProfileInput): Promise<TaxProfileOutput> {
      return unwrap(await c.put<TaxProfileOutput>(`${employee(employeeId)}/tax-profile`, input));
    },

    /** Statutory report CSV of a calculated run (payroll.read). */
    downloadStatutoryReport(runId: string): Promise<DownloadResult> {
      return c.download(`/payroll/runs/${seg(runId)}/statutory-report`);
    },
  };
}

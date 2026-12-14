/** module/tenant (merchant side): public sign-up, company profile, tenant settings. */
import { unwrap, type ApiClient } from "../core/client";

export type TenantStatus = "trial" | "active" | "suspended" | "terminated";

export interface SignupInput {
  companyName: string;
  companyCode: string;
  adminFullName: string;
  adminEmail: string;
  password: string;
  timezone?: string;
  locale?: "en" | "id";
  phone?: string;
  industry?: string;
}

export interface TenantOutput {
  id: string;
  code: string;
  name: string;
  legalName: string;
  email: string;
  phone: string;
  address: string;
  industry: string;
  logoUrl: string;
  status: TenantStatus;
  planId: string | null;
  maxEmployees: number;
  trialEndsAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SignupOutput {
  tenant: TenantOutput;
  adminUserId: string;
}

/** PUT /company (full profile). */
export interface UpdateCompanyInput {
  name: string;
  legalName: string;
  email: string;
  phone: string;
  address: string;
  industry: string;
  logoUrl: string;
}

export type PendingOrReject = "pending" | "reject";
export type ApproverMode = "manager_or_hr" | "hr_only";

/** PUT /settings (full settings). `workingDays` are ISO weekdays 1=Mon..7=Sun. */
export interface UpdateSettingsInput {
  timezone: string;
  locale: "en" | "id";
  workingDays: number[];
  lateGraceMinutes: number;
  earlyLeaveGraceMinutes: number;
  maxAccuracyMeters: number;
  lowAccuracyAction: PendingOrReject;
  mockLocationAction: PendingOrReject;
  deviceBindingEnabled: boolean;
  approverMode: ApproverMode;
  clockInWindowMinutes: number;
  maxDailyHours: number;
  maxWeeklyHours: number;
  minRestHours: number;
}

export interface SettingOutput extends UpdateSettingsInput {
  updatedAt: string;
}

export function createTenantApi(c: ApiClient) {
  return {
    async signup(input: SignupInput): Promise<SignupOutput> {
      return unwrap(await c.post<SignupOutput>("/tenants/signup", input, { auth: false }));
    },
    async getCompany(signal?: AbortSignal): Promise<TenantOutput> {
      return unwrap(await c.get<TenantOutput>("/company", { signal }));
    },
    async updateCompany(input: UpdateCompanyInput): Promise<TenantOutput> {
      return unwrap(await c.put<TenantOutput>("/company", input));
    },
    async getSettings(signal?: AbortSignal): Promise<SettingOutput> {
      return unwrap(await c.get<SettingOutput>("/settings", { signal }));
    },
    async updateSettings(input: UpdateSettingsInput): Promise<SettingOutput> {
      return unwrap(await c.put<SettingOutput>("/settings", input));
    },
  };
}

/**
 * SaaS Admin Portal API (platform staff). Only uses platform tokens; never imports merchant
 * modules. Tenant listings carry employee counts only — no employee personal data exists here.
 */
import { seg, unwrap, type ApiClient } from "../core/client";
import type { ListOutput, PaginationInput, TokenOutput } from "../core/types";
import { createBillingApi } from "./billing";

export * from "./billing";

export type PlatformRole = "super_admin" | "support" | "finance";
export const PLATFORM_ROLES: readonly PlatformRole[] = ["super_admin", "support", "finance"];
export type PlatformUserStatus = "active" | "disabled";
export type TenantStatus = "trial" | "active" | "suspended" | "terminated";
export const TENANT_STATUSES: readonly TenantStatus[] = [
  "trial",
  "active",
  "suspended",
  "terminated",
];

export const PLATFORM_REFRESH_PATH = "/platform/auth/refresh";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RefreshInput {
  refreshToken: string;
}

export interface UserOutput {
  id: string;
  email: string;
  fullName: string;
  role: PlatformRole;
  status: PlatformUserStatus;
  lastLoginAt: string | null;
  /** false until the account has enrolled an authenticator (mandatory before it can sign in) */
  twoFactorEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

/** A finished sign-in: tokens (flattened in the JSON) plus the user. */
export interface SessionOutput extends TokenOutput {
  user: UserOutput;
}

/**
 * The password step passed but a second factor is pending. "verify": enter an authenticator code (or a
 * recovery code); "setup": enroll an authenticator first. The challenge is valid for a few minutes and
 * opens only the /platform/auth/2fa/* endpoints.
 */
export interface TwoFactorChallengeOutput {
  twoFactor: "verify" | "setup";
  challengeToken: string;
  challengeExpiresAt: string;
}

/** POST /platform/auth/login answers with one of the two. */
export type LoginOutput = SessionOutput | TwoFactorChallengeOutput;

export function isTwoFactorChallenge(out: LoginOutput): out is TwoFactorChallengeOutput {
  return "challengeToken" in out && Boolean(out.challengeToken);
}

/** POST /platform/auth/2fa/setup and /enable take the challenge. */
export interface TwoFactorSetupOutput {
  /** base32 key to type into an authenticator app */
  secret: string;
  /** otpauth:// URI (what a QR code would encode) */
  otpauthUri: string;
}

/** POST /platform/auth/2fa/enable: the finished session plus the one-time recovery codes. */
export interface EnableTwoFactorOutput extends SessionOutput {
  recoveryCodes: string[];
}

/** POST /platform/auth/2fa/verify: give either `code` or `recoveryCode`. */
export interface VerifyTwoFactorInput {
  challengeToken: string;
  code?: string;
  recoveryCode?: string;
}

export interface CreateUserInput {
  email: string;
  fullName: string;
  role: PlatformRole;
  password: string;
}

/** PATCH: send only changed fields. */
export interface UpdateUserInput {
  fullName?: string;
  role?: PlatformRole;
  status?: PlatformUserStatus;
}

export type ListUsersInput = PaginationInput;

export interface ListAuditInput extends PaginationInput {
  targetType?: string;
  targetId?: string;
  action?: string;
}

export interface AuditLogOutput {
  id: string;
  actorUserId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  detail: unknown;
  ip: string;
  requestId: string;
  createdAt: string;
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

/** Tenant as seen by SaaS staff: lifecycle, plan and usage counts only. */
export interface PlatformTenantOutput extends TenantOutput {
  statusReason: string;
  planCode: string;
  employeeCount: number;
  activatedAt: string | null;
  suspendedAt: string | null;
  terminatedAt: string | null;
}

export interface ListTenantsInput extends PaginationInput {
  search?: string;
  status?: TenantStatus;
}

export interface CreateTenantInput {
  companyName: string;
  companyCode: string;
  adminFullName: string;
  adminEmail: string;
  password: string;
  timezone?: string;
  locale?: "en" | "id";
  phone?: string;
  industry?: string;
  planId?: string;
}

export interface SignupOutput {
  tenant: TenantOutput;
  adminUserId: string;
}

export interface ChangeTenantStatusInput {
  status: "active" | "suspended" | "terminated";
  reason?: string;
}

export interface AssignPlanInput {
  planId: string;
  maxEmployees?: number;
}

export interface CreatePlanInput {
  code: string;
  name: string;
  description?: string;
  maxEmployees: number;
  features?: string[];
  isActive?: boolean;
}
export type UpdatePlanInput = CreatePlanInput;

export type ListPlansInput = PaginationInput;

export interface PlanOutput {
  id: string;
  code: string;
  name: string;
  description: string;
  maxEmployees: number;
  features: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Lifecycle the backend accepts (module/tenant/tenant.go `transitions`). */
export const TENANT_TRANSITIONS: Record<TenantStatus, Array<ChangeTenantStatusInput["status"]>> = {
  trial: ["active", "suspended", "terminated"],
  active: ["suspended", "terminated"],
  suspended: ["active", "terminated"],
  terminated: [],
};

export function createPlatformApi(c: ApiClient) {
  const tenant = (id: string) => `/platform/tenants/${seg(id)}`;
  const plan = (id: string) => `/platform/plans/${seg(id)}`;
  return {
    billing: createBillingApi(c),
    auth: {
      async login(input: LoginInput): Promise<LoginOutput> {
        return unwrap(await c.post<LoginOutput>("/platform/auth/login", input, { auth: false }));
      },
      async setupTwoFactor(challengeToken: string): Promise<TwoFactorSetupOutput> {
        return unwrap(
          await c.post<TwoFactorSetupOutput>(
            "/platform/auth/2fa/setup",
            { challengeToken },
            { auth: false },
          ),
        );
      },
      async enableTwoFactor(challengeToken: string, code: string): Promise<EnableTwoFactorOutput> {
        return unwrap(
          await c.post<EnableTwoFactorOutput>(
            "/platform/auth/2fa/enable",
            { challengeToken, code },
            { auth: false },
          ),
        );
      },
      async verifyTwoFactor(input: VerifyTwoFactorInput): Promise<SessionOutput> {
        return unwrap(
          await c.post<SessionOutput>("/platform/auth/2fa/verify", input, { auth: false }),
        );
      },
      async logout(input: RefreshInput): Promise<void> {
        await c.post("/platform/auth/logout", input, { auth: false });
      },
      async me(signal?: AbortSignal): Promise<UserOutput> {
        return unwrap(await c.get<UserOutput>("/platform/auth/me", { signal }));
      },
    },
    tenants: {
      async list(
        input: ListTenantsInput = {},
        signal?: AbortSignal,
      ): Promise<ListOutput<PlatformTenantOutput>> {
        return unwrap(
          await c.get<ListOutput<PlatformTenantOutput>>("/platform/tenants", {
            query: { ...input },
            signal,
          }),
        );
      },
      async get(id: string, signal?: AbortSignal): Promise<PlatformTenantOutput> {
        return unwrap(await c.get<PlatformTenantOutput>(tenant(id), { signal }));
      },
      async create(input: CreateTenantInput): Promise<SignupOutput> {
        return unwrap(await c.post<SignupOutput>("/platform/tenants", input));
      },
      async changeStatus(
        id: string,
        input: ChangeTenantStatusInput,
      ): Promise<PlatformTenantOutput> {
        return unwrap(await c.post<PlatformTenantOutput>(`${tenant(id)}/status`, input));
      },
      async assignPlan(id: string, input: AssignPlanInput): Promise<PlatformTenantOutput> {
        return unwrap(await c.put<PlatformTenantOutput>(`${tenant(id)}/plan`, input));
      },
    },
    plans: {
      async list(
        input: ListPlansInput = {},
        signal?: AbortSignal,
      ): Promise<ListOutput<PlanOutput>> {
        return unwrap(
          await c.get<ListOutput<PlanOutput>>("/platform/plans", { query: { ...input }, signal }),
        );
      },
      async get(id: string): Promise<PlanOutput> {
        return unwrap(await c.get<PlanOutput>(plan(id)));
      },
      async create(input: CreatePlanInput): Promise<PlanOutput> {
        return unwrap(await c.post<PlanOutput>("/platform/plans", input));
      },
      async update(id: string, input: UpdatePlanInput): Promise<PlanOutput> {
        return unwrap(await c.put<PlanOutput>(plan(id), input));
      },
      async remove(id: string): Promise<void> {
        await c.delete(plan(id));
      },
    },
    users: {
      async list(
        input: ListUsersInput = {},
        signal?: AbortSignal,
      ): Promise<ListOutput<UserOutput>> {
        return unwrap(
          await c.get<ListOutput<UserOutput>>("/platform/users", { query: { ...input }, signal }),
        );
      },
      async create(input: CreateUserInput): Promise<UserOutput> {
        return unwrap(await c.post<UserOutput>("/platform/users", input));
      },
      async update(id: string, input: UpdateUserInput): Promise<UserOutput> {
        return unwrap(await c.patch<UserOutput>(`/platform/users/${seg(id)}`, input));
      },
      /** Clears a lost second factor and ends the account's sessions; they enroll again at next sign-in. */
      async resetTwoFactor(id: string): Promise<UserOutput> {
        return unwrap(await c.post<UserOutput>(`/platform/users/${seg(id)}/reset-two-factor`, {}));
      },
    },
    audit: {
      async list(
        input: ListAuditInput = {},
        signal?: AbortSignal,
      ): Promise<ListOutput<AuditLogOutput>> {
        return unwrap(
          await c.get<ListOutput<AuditLogOutput>>("/platform/audit-logs", {
            query: { ...input },
            signal,
          }),
        );
      },
    },
  };
}

export type PlatformApi = ReturnType<typeof createPlatformApi>;

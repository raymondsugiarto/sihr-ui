/** module/auth: tenant-user login, refresh, invite, password reset, user admin, device binding. */
import { seg, unwrap, type ApiClient } from "../core/client";
import type { ListOutput, PaginationInput, TokenOutput } from "../core/types";

export type TenantRole = "tenant_admin" | "hr" | "manager" | "employee";
export const TENANT_ROLES: readonly TenantRole[] = ["tenant_admin", "hr", "manager", "employee"];

export type UserStatus = "invited" | "active" | "disabled";

export interface LoginInput {
  companyCode: string;
  email: string;
  password: string;
  deviceId?: string;
}

export interface RefreshInput {
  refreshToken: string;
}

export interface AcceptInviteInput {
  token: string;
  password: string;
  deviceId?: string;
}

export interface ForgotPasswordInput {
  companyCode: string;
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  password: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface TenantRefOutput {
  id: string;
  code: string;
  name: string;
}

export interface UserOutput {
  id: string;
  employeeId: string | null;
  email: string;
  fullName: string;
  role: TenantRole;
  status: UserStatus;
  deviceBound: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** LoginOutput embeds authn.TokenOutput (flattened in JSON). */
export interface LoginOutput extends TokenOutput {
  user: UserOutput;
  tenant: TenantRefOutput;
}

export interface MeOutput {
  user: UserOutput;
  tenant: TenantRefOutput;
}

export interface ListUsersInput extends PaginationInput {
  search?: string;
  role?: TenantRole;
  status?: UserStatus;
}

export interface InviteUserInput {
  email: string;
  fullName: string;
  role: TenantRole;
}

export interface UpdateUserRoleInput {
  role: TenantRole;
}

export interface InviteOutput {
  user: UserOutput;
  expiresAt: string;
}

export function createAuthApi(c: ApiClient) {
  return {
    async login(input: LoginInput): Promise<LoginOutput> {
      return unwrap(await c.post<LoginOutput>("/auth/login", input, { auth: false }));
    },
    async logout(input: RefreshInput): Promise<void> {
      await c.post("/auth/logout", input, { auth: false });
    },
    async acceptInvite(input: AcceptInviteInput): Promise<LoginOutput> {
      return unwrap(await c.post<LoginOutput>("/auth/invitations/accept", input, { auth: false }));
    },
    /** Always 200 (no account enumeration). */
    async forgotPassword(input: ForgotPasswordInput): Promise<string> {
      return (await c.post("/auth/password/forgot", input, { auth: false })).message;
    },
    async resetPassword(input: ResetPasswordInput): Promise<string> {
      return (await c.post("/auth/password/reset", input, { auth: false })).message;
    },
    async me(signal?: AbortSignal): Promise<MeOutput> {
      return unwrap(await c.get<MeOutput>("/auth/me", { signal }));
    },
    /** Revokes the other sessions. */
    async changePassword(input: ChangePasswordInput): Promise<string> {
      return (await c.post("/auth/password/change", input)).message;
    },
  };
}

export function createUserApi(c: ApiClient) {
  const byId = (id: string) => `/users/${seg(id)}`;
  return {
    async list(input: ListUsersInput = {}, signal?: AbortSignal): Promise<ListOutput<UserOutput>> {
      return unwrap(await c.get<ListOutput<UserOutput>>("/users", { query: { ...input }, signal }));
    },
    async get(id: string): Promise<UserOutput> {
      return unwrap(await c.get<UserOutput>(byId(id)));
    },
    async invite(input: InviteUserInput): Promise<InviteOutput> {
      return unwrap(await c.post<InviteOutput>("/users/invitations", input));
    },
    async updateRole(id: string, input: UpdateUserRoleInput): Promise<UserOutput> {
      return unwrap(await c.patch<UserOutput>(`${byId(id)}/role`, input));
    },
    async disable(id: string): Promise<UserOutput> {
      return unwrap(await c.post<UserOutput>(`${byId(id)}/disable`));
    },
    async enable(id: string): Promise<UserOutput> {
      return unwrap(await c.post<UserOutput>(`${byId(id)}/enable`));
    },
    async resetDevice(id: string): Promise<UserOutput> {
      return unwrap(await c.post<UserOutput>(`${byId(id)}/reset-device`));
    },
  };
}

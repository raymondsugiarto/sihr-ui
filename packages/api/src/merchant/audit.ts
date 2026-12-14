/** module/audit: tenant audit trail (tenant_admin, hr). */
import { unwrap, type ApiClient } from "../core/client";
import type { ListOutput, PaginationInput } from "../core/types";

export interface ListAuditLogsInput extends PaginationInput {
  entityType?: string;
  entityId?: string;
  actorUserId?: string;
  action?: string;
}

export interface AuditLogOutput {
  id: string;
  actorUserId: string;
  actorRole: string;
  entityType: string;
  entityId: string;
  action: string;
  /** Raw JSON diff; `null` when absent. */
  changes: unknown;
  ip: string;
  requestId: string;
  createdAt: string;
}

export function createAuditApi(c: ApiClient) {
  return {
    async list(
      input: ListAuditLogsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<AuditLogOutput>> {
      return unwrap(
        await c.get<ListOutput<AuditLogOutput>>("/audit-logs", { query: { ...input }, signal }),
      );
    },
  };
}

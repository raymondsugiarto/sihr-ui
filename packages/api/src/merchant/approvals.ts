/** module/approval (web side): the unified approval inbox across leave, overtime and attendance (PRD 3.7). */
import { unwrap, type ApiClient } from "../core/client";
import type { ListOutput, PaginationInput } from "../core/types";

export type ApprovalKind = "leave" | "overtime" | "attendance_event" | "attendance_correction";
export const APPROVAL_KINDS: readonly ApprovalKind[] = [
  "leave",
  "overtime",
  "attendance_event",
  "attendance_correction",
];

/** GET /approvals. Without `kind` the sources are merged (first 100 items only). */
export interface ListApprovalsInput extends PaginationInput {
  kind?: ApprovalKind;
}

/** One pending item. `summary` is a display line; open the item in its own module to decide it. */
export interface ApprovalItemOutput {
  kind: ApprovalKind;
  id: string;
  employeeId: string;
  employeeName: string;
  summary: string;
  submittedAt: string;
}

export function createApprovalsApi(c: ApiClient) {
  return {
    async inbox(
      input: ListApprovalsInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<ApprovalItemOutput>> {
      const params = new URLSearchParams();
      if (input.kind) params.set("kind", input.kind);
      if (input.page) params.set("page", String(input.page));
      if (input.pageSize) params.set("pageSize", String(input.pageSize));
      const qs = params.toString();
      return unwrap(
        await c.get<ListOutput<ApprovalItemOutput>>(`/approvals${qs ? `?${qs}` : ""}`, { signal }),
      );
    },
  };
}

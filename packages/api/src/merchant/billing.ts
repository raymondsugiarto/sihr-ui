/** module/billing (Merchant Portal): the tenant's plan, usage and invoices. tenant_admin only. */
import { seg, unwrap, type ApiClient, type DownloadResult } from "../core/client";
import type { BillingCycle, InvoiceOutput, SubscriptionStatus } from "../core/billing";
import type { ListOutput, PaginationInput } from "../core/types";

/** GET /billing/plan. `subscribed: false` means no subscription yet (the other fields are empty). */
export interface BillingPlanOutput {
  subscribed: boolean;
  planId: string;
  planCode: string;
  planName: string;
  features: string[];
  billingCycle: BillingCycle | "";
  status: SubscriptionStatus | "";
  tenantStatus: string;
  currency: string;
  /** price of one billing cycle, before the discount */
  price: number;
  discountPercent: number;
  includedEmployees: number;
  perEmployeePrice: number;
  maxEmployees: number;
  startDate: string | null;
  nextInvoiceDate: string | null;
  trialEndsAt: string | null;
}

/** GET /billing/usage */
export interface BillingUsageOutput {
  employeeCount: number;
  includedEmployees: number;
  maxEmployees: number;
  remainingSlots: number;
  overIncluded: number;
  perEmployeePrice: number;
  estimatedOverage: number;
  currency: string;
}

export type MyInvoiceStatus = "issued" | "paid" | "void" | "overdue";
export const MY_INVOICE_STATUSES: readonly MyInvoiceStatus[] = [
  "issued",
  "paid",
  "void",
  "overdue",
];

export interface ListMyInvoicesInput extends PaginationInput {
  status?: MyInvoiceStatus;
}

export function createBillingApi(c: ApiClient) {
  const invoice = (id: string) => `/billing/invoices/${seg(id)}`;
  return {
    async plan(signal?: AbortSignal): Promise<BillingPlanOutput> {
      return unwrap(await c.get<BillingPlanOutput>("/billing/plan", { signal }));
    },
    async usage(signal?: AbortSignal): Promise<BillingUsageOutput> {
      return unwrap(await c.get<BillingUsageOutput>("/billing/usage", { signal }));
    },
    invoices: {
      /** Issued, paid and void only; never drafts. */
      async list(
        input: ListMyInvoicesInput = {},
        signal?: AbortSignal,
      ): Promise<ListOutput<InvoiceOutput>> {
        return unwrap(
          await c.get<ListOutput<InvoiceOutput>>("/billing/invoices", {
            query: { ...input },
            signal,
          }),
        );
      },
      async get(id: string, signal?: AbortSignal): Promise<InvoiceOutput> {
        return unwrap(await c.get<InvoiceOutput>(invoice(id), { signal }));
      },
      pdf(id: string, signal?: AbortSignal): Promise<DownloadResult> {
        return c.download(`${invoice(id)}/pdf`, { signal });
      },
    },
  };
}

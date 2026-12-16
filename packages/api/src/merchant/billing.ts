/** module/billing (Merchant Portal): the tenant's plan, usage and invoices. tenant_admin only. */
import { seg, unwrap, type ApiClient, type DownloadResult } from "../core/client";
import type {
  BillingCycle,
  InvoiceOutput,
  SubscriptionStatus,
  VirtualAccountOutput,
} from "../core/billing";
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
  /** free | self_serve | enterprise | custom ("" while on trial) */
  kind: string;
  /** paid self-serve period */
  periodStart: string | null;
  periodEnd: string | null;
  selfieRetentionDays: number;
  contractNumber: string;
  contractEnd: string | null;
  /** plans can be bought by virtual account */
  onlinePayment: boolean;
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
  /** no more employees can be added under the plan's cap */
  atLimit: boolean;
  suggestion: PlanSuggestionOutput | null;
}

/** An upgrade recommendation. enterprise: no self-serve plan holds the employees. */
export interface PlanSuggestionOutput {
  planId: string;
  planCode: string;
  planName: string;
  enterprise: boolean;
  /** capacity: the current plan cannot hold them; cheaper: the suggested plan costs less */
  reason: "capacity" | "cheaper";
  currentMonthlyCost: number;
  newMonthlyCost: number;
}

export interface CatalogPlanOutput {
  id: string;
  code: string;
  name: string;
  /** free | self_serve | enterprise | custom */
  kind: string;
  current: boolean;
  /** can be bought online now (self-serve, priced, fits the employee count) */
  purchasable: boolean;
  fits: boolean;
  includedEmployees: number;
  maxEmployees: number;
  monthlyPrice: number;
  /** per year */
  annualPrice: number;
  annualMonthlyPrice: number;
  perEmployeePrice: number;
  /** a month at the monthly price for today's employee count (base + overage) */
  monthlyCostNow: number;
  features: string[];
  selfieRetentionDays: number;
}

export interface BankOutput {
  key: string;
  name: string;
}

/** GET /billing/catalog */
export interface BillingCatalogOutput {
  currency: string;
  employeeCount: number;
  onlinePayment: boolean;
  plans: CatalogPlanOutput[];
  banks: BankOutput[];
  suggestion: PlanSuggestionOutput | null;
}

export interface CheckoutInput {
  planId: string;
  billingCycle: BillingCycle;
  bank: string;
}

export interface PayInvoiceInput {
  bank: string;
}

/** The issued invoice and the virtual account to pay it into. */
export interface CheckoutOutput {
  invoice: InvoiceOutput;
  payment: VirtualAccountOutput;
}

export type MyInvoiceStatus = "issued" | "paid" | "void" | "overdue" | "expired";
export const MY_INVOICE_STATUSES: readonly MyInvoiceStatus[] = [
  "issued",
  "paid",
  "void",
  "overdue",
  "expired",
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
    async catalog(signal?: AbortSignal): Promise<BillingCatalogOutput> {
      return unwrap(await c.get<BillingCatalogOutput>("/billing/catalog", { signal }));
    },
    /** Issues the plan invoice and opens a DOKU virtual account; the same request again returns the open one. */
    async checkout(input: CheckoutInput): Promise<CheckoutOutput> {
      return unwrap(await c.post<CheckoutOutput>("/billing/checkout", input));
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
      /** A virtual account for an unpaid checkout or overage invoice. */
      async pay(id: string, input: PayInvoiceInput): Promise<CheckoutOutput> {
        return unwrap(await c.post<CheckoutOutput>(`${invoice(id)}/pay`, input));
      },
    },
  };
}

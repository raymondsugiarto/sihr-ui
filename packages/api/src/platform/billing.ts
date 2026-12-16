/**
 * SaaS billing (backend: module/billing, base /platform/billing). Platform roles super_admin and
 * finance only; reversing a payment is super_admin only. File endpoints return raw bodies.
 */
import { seg, unwrap, type ApiClient, type DownloadResult } from "../core/client";
import type {
  BillingCycle,
  InvoiceFilterStatus,
  InvoiceOutput,
  PaymentMethod,
  SubscriptionStatus,
} from "../core/billing";
import type { ExportFormat, ListOutput, PaginationInput } from "../core/types";

export interface BillingSettingsInput {
  sellerName: string;
  sellerAddress: string;
  sellerTaxId: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  paymentInstructions: string;
  taxEnabled: boolean;
  taxPercent: number;
  dueDays: number;
  invoicePrefix: string;
}

export interface BillingSettingsOutput extends BillingSettingsInput {
  updatedAt: string;
}

export interface BillingSummaryOutput {
  currency: string;
  asOf: string | null;
  /** overdue is a subset of issued */
  counts: { draft: number; issued: number; paid: number; void: number; overdue: number };
  totals: { draft: number; issued: number; paid: number; void: number };
  outstanding: number;
  overdue: number;
  paidThisMonth: number;
}

// ---- plan prices ----

export interface PlanPriceInput {
  monthlyPrice: number;
  annualPrice: number;
  perEmployeePrice: number;
  includedEmployees: number;
  effectiveFrom: string;
  note: string;
}
export interface CreatePlanPriceInput extends PlanPriceInput {
  planId: string;
}
export type UpdatePlanPriceInput = PlanPriceInput;

export interface ListPlanPricesInput extends PaginationInput {
  planId?: string;
}

export interface PlanPriceOutput extends CreatePlanPriceInput {
  id: string;
  planCode: string;
  planName: string;
  currency: string;
  /** true for the version in force today */
  current: boolean;
  createdAt: string;
  updatedAt: string;
}

// ---- subscriptions ----

export interface SetSubscriptionInput {
  planId: string;
  billingCycle: BillingCycle;
  startDate: string;
  nextInvoiceDate?: string;
  status: SubscriptionStatus;
  customMonthlyPrice?: number | null;
  discountPercent: number;
  discountReason: string;
  trialEndsAt?: string;
}

export interface SubscriptionOutput {
  id: string;
  tenantId: string;
  tenantCode: string;
  tenantName: string;
  planId: string;
  planCode: string;
  planName: string;
  billingCycle: BillingCycle;
  startDate: string | null;
  nextInvoiceDate: string | null;
  status: SubscriptionStatus;
  customMonthlyPrice: number | null;
  discountPercent: number;
  discountReason: string;
  trialEndsAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  overageBilledThrough: string | null;
  contractNumber: string;
  contractStart: string | null;
  contractEnd: string | null;
  contractTerms: string;
  contractMaxEmployees: number;
  createdAt: string;
  updatedAt: string;
}

/** PUT /platform/billing/tenants/:tenantId/enterprise */
export interface SetEnterpriseInput {
  contractNumber: string;
  contractStart: string;
  contractEnd?: string;
  contractTerms: string;
  /** 0 = unlimited */
  maxEmployees: number;
  /** used when invoices are generated from nextInvoiceDate */
  monthlyPrice?: number | null;
  billingCycle?: BillingCycle;
  /** empty = invoices are created by hand only */
  nextInvoiceDate?: string;
}

export interface MarkPaidInput {
  paidDate: string;
  method?: PaymentMethod;
  reference: string;
  note: string;
}

export interface JobsOutput {
  trialsRecorded: number;
  trialsEnded: number;
  pastDue: number;
  lapsed: number;
  virtualAccountsExpired: number;
  invoicesExpired: number;
  overageInvoices: number;
  overdueMarked: number;
  errors: string[];
}

export interface ListSubscriptionsInput extends PaginationInput {
  status?: SubscriptionStatus;
}

export interface MarkPastDueOutput {
  dryRun: boolean;
  marked: number;
  tenantIds: string[];
}

// ---- invoices ----

export interface InvoiceLineInput {
  description: string;
  quantity: number;
  /** negative = discount */
  unitPrice: number;
}

export interface CreateInvoiceInput {
  tenantId: string;
  periodStart?: string;
  periodEnd?: string;
  dueDate?: string;
  taxPercent?: number | null;
  notes: string;
  lines: InvoiceLineInput[];
}
export type UpdateInvoiceInput = Omit<CreateInvoiceInput, "tenantId">;

export interface GenerateInvoiceInput {
  tenantId: string;
  periodStart: string;
  periodEnd?: string;
}

export interface GenerateAllInput {
  periodStart?: string;
}

export type GenerateResult = "created" | "would_create" | "skipped" | "failed";

export interface GenerateAllItem {
  tenantId: string;
  tenantCode: string;
  result: GenerateResult;
  reason: string;
  invoice: InvoiceOutput | null;
}

export interface GenerateAllOutput {
  dryRun: boolean;
  created: number;
  skipped: number;
  failed: number;
  items: GenerateAllItem[];
}

export interface IssueInvoiceInput {
  issueDate?: string;
  dueDate?: string;
}

export interface RecordPaymentInput {
  amount: number;
  /** instant (RFC 3339) */
  paidAt: string;
  method: PaymentMethod;
  reference: string;
  note: string;
}

export interface InvoiceFilters {
  tenantId?: string;
  status?: InvoiceFilterStatus;
  /** filter on the period start, inclusive */
  from?: string;
  to?: string;
  search?: string;
}
export interface ListInvoicesInput extends InvoiceFilters, PaginationInput {}

export function createBillingApi(c: ApiClient) {
  const base = "/platform/billing";
  const invoice = (id: string) => `${base}/invoices/${seg(id)}`;
  const price = (id: string) => `${base}/plan-prices/${seg(id)}`;
  const subscription = (tenantId: string) => `${base}/tenants/${seg(tenantId)}/subscription`;
  return {
    settings: {
      async get(signal?: AbortSignal): Promise<BillingSettingsOutput> {
        return unwrap(await c.get<BillingSettingsOutput>(`${base}/settings`, { signal }));
      },
      async update(input: BillingSettingsInput): Promise<BillingSettingsOutput> {
        return unwrap(await c.put<BillingSettingsOutput>(`${base}/settings`, input));
      },
    },
    async summary(signal?: AbortSignal): Promise<BillingSummaryOutput> {
      return unwrap(await c.get<BillingSummaryOutput>(`${base}/summary`, { signal }));
    },
    /** The billing sweep: trial end, lapses, expired virtual accounts, overage, overdue. */
    async runJobs(): Promise<JobsOutput> {
      return unwrap(await c.post<JobsOutput>(`${base}/jobs/run`));
    },
    planPrices: {
      async list(
        input: ListPlanPricesInput = {},
        signal?: AbortSignal,
      ): Promise<ListOutput<PlanPriceOutput>> {
        return unwrap(
          await c.get<ListOutput<PlanPriceOutput>>(`${base}/plan-prices`, {
            query: { ...input },
            signal,
          }),
        );
      },
      async get(id: string, signal?: AbortSignal): Promise<PlanPriceOutput> {
        return unwrap(await c.get<PlanPriceOutput>(price(id), { signal }));
      },
      async create(input: CreatePlanPriceInput): Promise<PlanPriceOutput> {
        return unwrap(await c.post<PlanPriceOutput>(`${base}/plan-prices`, input));
      },
      async update(id: string, input: UpdatePlanPriceInput): Promise<PlanPriceOutput> {
        return unwrap(await c.put<PlanPriceOutput>(price(id), input));
      },
      async remove(id: string): Promise<void> {
        await c.delete(price(id));
      },
    },
    subscriptions: {
      async list(
        input: ListSubscriptionsInput = {},
        signal?: AbortSignal,
      ): Promise<ListOutput<SubscriptionOutput>> {
        return unwrap(
          await c.get<ListOutput<SubscriptionOutput>>(`${base}/subscriptions`, {
            query: { ...input },
            signal,
          }),
        );
      },
      /** 404 when the tenant has no subscription yet. */
      async get(tenantId: string, signal?: AbortSignal): Promise<SubscriptionOutput> {
        return unwrap(await c.get<SubscriptionOutput>(subscription(tenantId), { signal }));
      },
      async set(tenantId: string, input: SetSubscriptionInput): Promise<SubscriptionOutput> {
        return unwrap(await c.put<SubscriptionOutput>(subscription(tenantId), input));
      },
      /** Puts the tenant on an Enterprise contract (plan, terms, employee cap). */
      async setEnterprise(
        tenantId: string,
        input: SetEnterpriseInput,
      ): Promise<SubscriptionOutput> {
        return unwrap(
          await c.put<SubscriptionOutput>(`${base}/tenants/${seg(tenantId)}/enterprise`, input),
        );
      },
      /** Marks active subscriptions with an overdue invoice past_due. `dryRun` only counts. */
      async markPastDue(dryRun: boolean): Promise<MarkPastDueOutput> {
        return unwrap(
          await c.post<MarkPastDueOutput>(`${base}/subscriptions/mark-past-due`, undefined, {
            query: { dryRun },
          }),
        );
      },
    },
    invoices: {
      async list(
        input: ListInvoicesInput = {},
        signal?: AbortSignal,
      ): Promise<ListOutput<InvoiceOutput>> {
        return unwrap(
          await c.get<ListOutput<InvoiceOutput>>(`${base}/invoices`, {
            query: { ...input },
            signal,
          }),
        );
      },
      async get(id: string, signal?: AbortSignal): Promise<InvoiceOutput> {
        return unwrap(await c.get<InvoiceOutput>(invoice(id), { signal }));
      },
      /** A manual draft. */
      async create(input: CreateInvoiceInput): Promise<InvoiceOutput> {
        return unwrap(await c.post<InvoiceOutput>(`${base}/invoices`, input));
      },
      /** Drafts only; the lines are replaced. */
      async update(id: string, input: UpdateInvoiceInput): Promise<InvoiceOutput> {
        return unwrap(await c.put<InvoiceOutput>(invoice(id), input));
      },
      /** `dryRun: true` previews the draft (lines and totals) without saving. 409 on a duplicate period. */
      async generate(input: GenerateInvoiceInput, dryRun: boolean): Promise<InvoiceOutput> {
        return unwrap(
          await c.post<InvoiceOutput>(`${base}/invoices/generate`, input, { query: { dryRun } }),
        );
      },
      async generateAll(input: GenerateAllInput, dryRun: boolean): Promise<GenerateAllOutput> {
        return unwrap(
          await c.post<GenerateAllOutput>(`${base}/invoices/generate-all`, input, {
            query: { dryRun },
          }),
        );
      },
      /** Numbers and locks the draft and notifies the tenant admins. */
      async issue(id: string, input: IssueInvoiceInput = {}): Promise<InvoiceOutput> {
        return unwrap(await c.post<InvoiceOutput>(`${invoice(id)}/issue`, input));
      },
      async void(id: string, reason: string): Promise<InvoiceOutput> {
        return unwrap(await c.post<InvoiceOutput>(`${invoice(id)}/void`, { reason }));
      },
      /** Records the whole balance as paid on paidDate (audited). */
      async markPaid(id: string, input: MarkPaidInput): Promise<InvoiceOutput> {
        return unwrap(await c.post<InvoiceOutput>(`${invoice(id)}/mark-paid`, input));
      },
      /** Reverses every payment of a paid invoice (audited). */
      async unmarkPaid(id: string, reason: string): Promise<InvoiceOutput> {
        return unwrap(await c.post<InvoiceOutput>(`${invoice(id)}/unmark-paid`, { reason }));
      },
      async recordPayment(id: string, input: RecordPaymentInput): Promise<InvoiceOutput> {
        return unwrap(await c.post<InvoiceOutput>(`${invoice(id)}/payments`, input));
      },
      /** super_admin only. */
      async reversePayment(paymentId: string, reason: string): Promise<InvoiceOutput> {
        return unwrap(
          await c.post<InvoiceOutput>(`${base}/payments/${seg(paymentId)}/reverse`, { reason }),
        );
      },
      pdf(id: string, signal?: AbortSignal): Promise<DownloadResult> {
        return c.download(`${invoice(id)}/pdf`, { signal });
      },
      /** The list filters, no paging. */
      export(
        format: ExportFormat,
        filters: InvoiceFilters = {},
        signal?: AbortSignal,
      ): Promise<DownloadResult> {
        return c.download(`${base}/invoices/export`, { query: { ...filters, format }, signal });
      },
    },
  };
}

export type BillingApi = ReturnType<typeof createBillingApi>;

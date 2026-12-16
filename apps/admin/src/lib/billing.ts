/** Billing helpers for the SaaS Admin Portal: invoice action rules, live totals and form schemas. */
import { z } from "zod";
import { PAYMENT_METHODS, type InvoiceOutput, type PaymentOutput } from "@hr/api/core";
import type {
  InvoiceLineInput,
  SetEnterpriseInput,
  SetSubscriptionInput,
  SubscriptionOutput,
} from "@hr/api/platform";
import type { Permission } from "./permissions";

type Can = (p: Permission) => boolean;

export interface InvoiceActions {
  edit: boolean;
  issue: boolean;
  void: boolean;
  recordPayment: boolean;
  /** Record the whole balance as paid on a date (issued or expired, with a balance). */
  markPaid: boolean;
  /** Reverse every payment of a paid invoice. */
  unmarkPaid: boolean;
  /** Always available to staff who can read billing. */
  pdf: boolean;
}

/**
 * What the viewer may do with an invoice. Mirrors the backend state machine:
 * draft -> issued -> paid; draft -> void; issued -> void only without payments; void is final;
 * issued -> expired (an unpaid checkout) -> paid; paid -> issued by unmarking (payments reversed).
 */
export function invoiceActions(invoice: InvoiceOutput, can: Can): InvoiceActions {
  const write = can("billing.write");
  const { status } = invoice;
  return {
    edit: write && status === "draft",
    issue: write && status === "draft",
    void: write && (status === "draft" || (status === "issued" && invoice.amountPaid === 0)),
    recordPayment: write && status === "issued" && invoice.balance > 0,
    markPaid: write && (status === "issued" || status === "expired") && invoice.balance > 0,
    unmarkPaid: write && status === "paid",
    pdf: can("billing.read"),
  };
}

/** Reversing a payment: super_admin only, only for a live payment on an issued or paid invoice. */
export function canReversePayment(
  invoice: InvoiceOutput,
  payment: PaymentOutput,
  can: Can,
): boolean {
  return (
    can("billing.reversePayment") &&
    !payment.reversed &&
    (invoice.status === "issued" || invoice.status === "paid")
  );
}

/** Round half away from zero of `value * percent / 100` in whole rupiah (percent has 2 decimals). */
export function taxOf(subtotal: number, percent: number): number {
  const bp = BigInt(Math.round(percent * 100));
  const num = BigInt(Math.trunc(subtotal)) * bp;
  const abs = num < 0n ? -num : num;
  const rounded = (abs * 2n + 10000n) / 20000n;
  return Number(num < 0n ? -rounded : rounded);
}

export interface LineTotals {
  subtotal: number;
  taxAmount: number;
  total: number;
}

export function sumLines(
  lines: ReadonlyArray<Pick<InvoiceLineInput, "quantity" | "unitPrice">>,
  taxPercent: number,
): LineTotals {
  const subtotal = lines.reduce(
    (sum, l) => sum + (Number.isFinite(l.quantity * l.unitPrice) ? l.quantity * l.unitPrice : 0),
    0,
  );
  const taxAmount = taxOf(subtotal, Number.isFinite(taxPercent) ? taxPercent : 0);
  return { subtotal, taxAmount, total: subtotal + taxAmount };
}

const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date");
const optionalDate = z.union([z.literal(""), dateField]);
const wholeNumber = z.number({ error: "Enter a whole number" }).int("Enter a whole number");

export const invoiceLineSchema = z.object({
  description: z.string().trim().min(1, "Enter a description").max(500),
  quantity: wholeNumber.min(1, "At least 1").max(1_000_000),
  unitPrice: wholeNumber.min(-1_000_000_000_000).max(1_000_000_000_000),
});

/** Manual invoice form. `taxPercent` is NaN when the field is empty (use the billing settings). */
export const manualInvoiceSchema = z
  .object({
    tenantId: z.string().min(1, "Pick a company"),
    periodStart: optionalDate,
    periodEnd: optionalDate,
    dueDate: optionalDate,
    taxPercent: z.union([z.nan(), z.number().min(0).max(100)]),
    notes: z.string().max(2000),
    lines: z.array(invoiceLineSchema).min(1, "Add at least one line").max(100),
  })
  .refine((v) => !v.periodStart || !v.periodEnd || v.periodEnd >= v.periodStart, {
    path: ["periodEnd"],
    message: "Period end must not be before the start",
  });
export type ManualInvoiceValues = z.input<typeof manualInvoiceSchema>;

export interface PaymentMessages {
  amountMin: string;
  amountMax: string;
  paidAt: string;
}

/** The payment form never accepts more than the outstanding balance. */
export function paymentSchema(balance: number, m: PaymentMessages) {
  return z.object({
    amount: z
      .number({ error: m.amountMin })
      .int(m.amountMin)
      .min(1, m.amountMin)
      .max(balance, m.amountMax),
    paidAt: z.string().min(1, m.paidAt),
    method: z.enum(PAYMENT_METHODS),
    reference: z.string().trim().max(100),
    note: z.string().trim().max(500),
  });
}

/** Mark paid: the date the money arrived (not in the future), with an optional reference and note. */
export function markPaidSchema(today: string, futureMessage: string) {
  return z.object({
    paidDate: dateField.refine((d) => d <= today, futureMessage),
    reference: z.string().trim().max(100),
    note: z.string().trim().max(500),
  });
}
export type MarkPaidValues = z.input<ReturnType<typeof markPaidSchema>>;

/** Enterprise contract. maxEmployees 0 = unlimited; the monthly price is optional (manual invoices). */
export const enterpriseSchema = z
  .object({
    contractNumber: z.string().trim().min(1, "Enter the contract number").max(50),
    contractStart: dateField,
    contractEnd: optionalDate,
    contractTerms: z.string().trim().max(5000),
    maxEmployees: wholeNumber.min(0).max(1000000),
    monthlyPrice: z.union([z.nan(), wholeNumber.min(0)]),
    nextInvoiceDate: optionalDate,
  })
  .refine((v) => !v.contractEnd || v.contractEnd >= v.contractStart, {
    path: ["contractEnd"],
    message: "Must not be before the contract start",
  });
export type EnterpriseValues = z.input<typeof enterpriseSchema>;

export function enterpriseInput(v: z.output<typeof enterpriseSchema>): SetEnterpriseInput {
  return {
    contractNumber: v.contractNumber,
    contractStart: v.contractStart,
    contractEnd: v.contractEnd || undefined,
    contractTerms: v.contractTerms,
    maxEmployees: v.maxEmployees,
    monthlyPrice: Number.isNaN(v.monthlyPrice) ? null : v.monthlyPrice,
    billingCycle: "monthly",
    nextInvoiceDate: v.nextInvoiceDate || undefined,
  };
}

export function enterpriseDefaults(
  sub: SubscriptionOutput | null,
  today: string,
): EnterpriseValues {
  const isEnt = sub?.status === "enterprise";
  return {
    contractNumber: isEnt ? sub.contractNumber : "",
    contractStart: (isEnt ? sub.contractStart : null) ?? today,
    contractEnd: (isEnt ? sub.contractEnd : null) ?? "",
    contractTerms: isEnt ? sub.contractTerms : "",
    maxEmployees: isEnt ? sub.contractMaxEmployees : 0,
    monthlyPrice: sub?.customMonthlyPrice ?? Number.NaN,
    nextInvoiceDate: (isEnt ? sub.nextInvoiceDate : null) ?? "",
  };
}

export const reasonSchema = z.object({
  reason: z.string().trim().min(3).max(500),
});

export const priceVersionSchema = z.object({
  planId: z.string().min(1),
  effectiveFrom: dateField,
  monthlyPrice: wholeNumber.min(0).max(1_000_000_000_000),
  annualPrice: wholeNumber.min(0).max(1_000_000_000_000),
  perEmployeePrice: wholeNumber.min(0).max(1_000_000_000),
  includedEmployees: wholeNumber.min(0).max(1_000_000),
  note: z.string().trim().max(500),
});
export type PriceVersionValues = z.input<typeof priceVersionSchema>;

export const settingsSchema = z.object({
  sellerName: z.string().trim().min(1).max(255),
  sellerAddress: z.string().max(1000),
  sellerTaxId: z.string().max(50),
  bankName: z.string().max(100),
  bankAccountNumber: z.string().max(50),
  bankAccountHolder: z.string().max(255),
  paymentInstructions: z.string().max(2000),
  taxEnabled: z.boolean(),
  taxPercent: z.number().min(0).max(100),
  dueDays: wholeNumber.min(0).max(365),
  invoicePrefix: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{1,10}$/),
});
export type SettingsValues = z.input<typeof settingsSchema>;

/** Statuses staff set by hand; free (after a trial or lapse) and enterprise (contract) are set by their own flows. */
export const MANUAL_SUBSCRIPTION_STATUSES = ["trial", "active", "past_due", "cancelled"] as const;
export type ManualSubscriptionStatus = (typeof MANUAL_SUBSCRIPTION_STATUSES)[number];

export function isManualStatus(s: string | undefined): s is ManualSubscriptionStatus {
  return (MANUAL_SUBSCRIPTION_STATUSES as readonly string[]).includes(s ?? "");
}

export const subscriptionSchema = z
  .object({
    tenantId: z.string().min(1),
    planId: z.string().min(1),
    billingCycle: z.enum(["monthly", "annual"]),
    startDate: dateField,
    nextInvoiceDate: optionalDate,
    status: z.enum(MANUAL_SUBSCRIPTION_STATUSES),
    customMonthlyPrice: z.union([z.nan(), wholeNumber.min(0).max(1_000_000_000_000)]),
    discountPercent: z.number({ error: "Enter a number" }).min(0).max(100),
    discountReason: z.string().trim().max(255),
    trialEndsAt: optionalDate,
  })
  .refine((v) => v.discountPercent === 0 || v.discountReason.length > 0, {
    path: ["discountReason"],
    message: "A reason is required when a discount is set",
  });
export type SubscriptionValues = z.input<typeof subscriptionSchema>;

export function subscriptionInput(v: z.output<typeof subscriptionSchema>): SetSubscriptionInput {
  return {
    planId: v.planId,
    billingCycle: v.billingCycle,
    startDate: v.startDate,
    nextInvoiceDate: v.nextInvoiceDate || undefined,
    status: v.status,
    customMonthlyPrice: Number.isNaN(v.customMonthlyPrice) ? null : v.customMonthlyPrice,
    discountPercent: v.discountPercent,
    discountReason: v.discountReason,
    trialEndsAt: v.trialEndsAt || undefined,
  };
}

export function subscriptionDefaults(
  tenantId: string,
  sub: SubscriptionOutput | null,
  today: string,
): SubscriptionValues {
  return {
    tenantId,
    planId: sub?.planId ?? "",
    billingCycle: sub?.billingCycle ?? "monthly",
    startDate: sub?.startDate ?? today,
    nextInvoiceDate: sub?.nextInvoiceDate ?? "",
    status: isManualStatus(sub?.status) ? sub.status : "active",
    customMonthlyPrice: sub?.customMonthlyPrice ?? Number.NaN,
    discountPercent: sub?.discountPercent ?? 0,
    discountReason: sub?.discountReason ?? "",
    trialEndsAt: sub?.trialEndsAt ?? "",
  };
}

/** Today's civil date in the browser zone (platform staff have no tenant zone). */
export function todayLocal(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** "YYYY-MM-DDTHH:mm" for a datetime-local input, in the browser zone. */
export function toLocalInput(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${todayLocal(now)}T${p(now.getHours())}:${p(now.getMinutes())}`;
}

/** A datetime-local value (browser zone) as an RFC 3339 instant. */
export function localInputToInstant(value: string): string {
  return new Date(value).toISOString();
}

/** First day of the month containing `date` ("YYYY-MM-DD"). */
export function firstOfMonth(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

export type PriceVersionPhase = "current" | "upcoming" | "past";

/** The version in force today is `current`; later ones are `upcoming` (editable), earlier `past`. */
export function priceVersionPhase(
  p: { current: boolean; effectiveFrom: string | null },
  today: string,
): PriceVersionPhase {
  if (p.current) return "current";
  return (p.effectiveFrom ?? "") > today ? "upcoming" : "past";
}

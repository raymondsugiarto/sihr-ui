/**
 * Billing wire types shared by both portals (backend: module/billing dto.go). Money is whole rupiah,
 * dates are civil "YYYY-MM-DD" (or null), instants are RFC 3339.
 */

export const INVOICE_STATUSES = ["draft", "issued", "paid", "void"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

/** List filter: the stored statuses plus the computed "overdue". */
export const INVOICE_FILTER_STATUSES = ["draft", "issued", "paid", "void", "overdue"] as const;
export type InvoiceFilterStatus = (typeof INVOICE_FILTER_STATUSES)[number];

export const PAYMENT_METHODS = ["bank_transfer", "cash", "other"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const BILLING_CYCLES = ["monthly", "annual"] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const SUBSCRIPTION_STATUSES = ["trial", "active", "past_due", "cancelled"] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export interface InvoiceLineOutput {
  id: string;
  position: number;
  kind: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface PaymentOutput {
  id: string;
  amount: number;
  /** instant */
  paidAt: string;
  method: PaymentMethod;
  reference: string;
  note: string;
  /** staff-only fields (absent in the Merchant Portal) */
  recordedBy?: string;
  reversed: boolean;
  reversedAt?: string | null;
  reversedBy?: string;
  reverseReason?: string;
  createdAt: string;
}

/** lines and payments are filled on detail responses only (empty arrays on list rows). */
export interface InvoiceOutput {
  id: string;
  /** empty until the invoice is issued */
  number: string;
  tenantId: string;
  companyCode: string;
  companyName: string;
  companyAddress: string;
  source: string;
  status: InvoiceStatus;
  /** computed: issued, unpaid balance, past the due date */
  overdue: boolean;
  periodStart: string | null;
  periodEnd: string | null;
  issueDate: string | null;
  dueDate: string | null;
  currency: string;
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
  amountPaid: number;
  balance: number;
  paidAt: string | null;
  notes: string;
  issuedAt: string | null;
  voidedAt: string | null;
  voidReason: string;
  lines: InvoiceLineOutput[];
  payments: PaymentOutput[];
  /** true on a dry-run preview (nothing was saved) */
  dryRun?: boolean;
  createdAt: string;
  updatedAt: string;
}

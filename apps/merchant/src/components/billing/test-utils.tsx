import type { InvoiceOutput, InvoiceStatus, PaymentOutput } from "@hr/api/core";
import type { BillingPlanOutput, BillingUsageOutput } from "@hr/api/merchant";

export function envelope(data: unknown, status = 200) {
  return new Response(
    JSON.stringify({
      code: status === 200 ? "SUCCESS" : status === 404 ? "NOT_FOUND" : "INTERNAL_ERROR",
      message: status === 200 ? "" : "Server said no",
      errors: [],
      data,
      timestamp: "",
    }),
    { status, headers: { "Content-Type": "application/json" } },
  );
}

export function page<T>(items: T[]) {
  return { items, pagination: { page: 1, pageSize: 10, totalItems: items.length, totalPages: 1 } };
}

export const plan: BillingPlanOutput = {
  subscribed: true,
  planId: "p1",
  planCode: "BUSINESS",
  planName: "Business",
  features: ["attendance", "payroll"],
  billingCycle: "monthly",
  status: "active",
  tenantStatus: "active",
  currency: "IDR",
  price: 1500000,
  discountPercent: 10,
  includedEmployees: 50,
  perEmployeePrice: 20000,
  maxEmployees: 100,
  startDate: "2026-01-01",
  nextInvoiceDate: "2027-01-01",
  trialEndsAt: null,
};

export const noPlan: BillingPlanOutput = {
  ...plan,
  subscribed: false,
  planId: "",
  planCode: "",
  planName: "",
  features: [],
  billingCycle: "",
  status: "",
  price: 0,
  discountPercent: 0,
  includedEmployees: 0,
  perEmployeePrice: 0,
  maxEmployees: 0,
  startDate: null,
  nextInvoiceDate: null,
};

export const usage: BillingUsageOutput = {
  employeeCount: 60,
  includedEmployees: 50,
  maxEmployees: 100,
  remainingSlots: 40,
  overIncluded: 10,
  perEmployeePrice: 20000,
  estimatedOverage: 200000,
  currency: "IDR",
};

export function payment(over: Partial<PaymentOutput> = {}): PaymentOutput {
  return {
    id: "pay1",
    amount: 500000,
    paidAt: "2026-12-10T03:00:00Z",
    method: "bank_transfer",
    reference: "TRX-1",
    note: "",
    reversed: false,
    createdAt: "2026-12-10T03:00:00Z",
    ...over,
  };
}

export function invoice(
  status: Exclude<InvoiceStatus, "draft">,
  over: Partial<InvoiceOutput> = {},
): InvoiceOutput {
  return {
    id: "inv1",
    number: "INV-2026-000001",
    tenantId: "t1",
    companyCode: "ACME",
    companyName: "Acme Corp",
    companyAddress: "Jakarta",
    source: "generated",
    status,
    overdue: false,
    periodStart: "2026-12-01",
    periodEnd: "2026-12-31",
    issueDate: "2026-12-01",
    dueDate: "2026-12-15",
    currency: "IDR",
    subtotal: 1000000,
    taxPercent: 11,
    taxAmount: 110000,
    total: 1110000,
    amountPaid: 0,
    balance: 1110000,
    paidAt: null,
    notes: "",
    issuedAt: "2026-12-01T01:00:00Z",
    voidedAt: null,
    voidReason: "",
    lines: [
      {
        id: "l1",
        position: 1,
        kind: "plan",
        description: "Business plan, monthly",
        quantity: 1,
        unitPrice: 1000000,
        amount: 1000000,
      },
    ],
    payments: [],
    createdAt: "2026-12-01T01:00:00Z",
    updatedAt: "2026-12-01T01:00:00Z",
    ...over,
  };
}

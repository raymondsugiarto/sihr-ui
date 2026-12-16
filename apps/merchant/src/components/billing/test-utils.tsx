import type { InvoiceOutput, InvoiceStatus, PaymentOutput } from "@hr/api/core";
import type { BillingCatalogOutput, BillingPlanOutput, BillingUsageOutput } from "@hr/api/merchant";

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
  kind: "custom",
  periodStart: null,
  periodEnd: null,
  selfieRetentionDays: 0,
  contractNumber: "",
  contractEnd: null,
  onlinePayment: false,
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
  atLimit: false,
  suggestion: null,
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
    paymentStatus: status === "issued" ? "unpaid" : status,
    isPaid: status === "paid",
    purpose: "",
    planId: "",
    billingCycle: "",
    expiresAt: null,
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

/** The launch catalog for a company with 12 employees on Starter. */
export const catalog: BillingCatalogOutput = {
  currency: "IDR",
  employeeCount: 12,
  onlinePayment: true,
  banks: [
    { key: "bca", name: "BCA" },
    { key: "mandiri", name: "Mandiri" },
  ],
  suggestion: null,
  plans: [
    ["GRATIS", "Gratis", "free", 0, 0, 0, 5, 5, 30],
    ["STARTER", "Starter", "self_serve", 350000, 3600000, 35000, 10, 150, 180],
    ["BASIC", "Basic", "self_serve", 600000, 6000000, 30000, 20, 150, 180],
    ["ENTERPRISE", "Enterprise", "enterprise", 0, 0, 0, 0, 0, 365],
  ].map(([code, name, kind, monthly, annual, per, included, max, retention]) => ({
    id: `plan-${String(code).toLowerCase()}`,
    code: String(code),
    name: String(name),
    kind: String(kind),
    current: code === "STARTER",
    purchasable: kind === "self_serve",
    fits: code !== "GRATIS",
    includedEmployees: Number(included),
    maxEmployees: Number(max),
    monthlyPrice: Number(monthly),
    annualPrice: Number(annual),
    annualMonthlyPrice: Number(annual) / 12,
    perEmployeePrice: Number(per),
    monthlyCostNow: Number(monthly) + Math.max(0, 12 - Number(included)) * Number(per),
    features: ["attendance", "employees"],
    selfieRetentionDays: Number(retention),
  })),
};

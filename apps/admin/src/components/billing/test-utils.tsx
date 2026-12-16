import type { InvoiceOutput, InvoiceStatus, PaymentOutput } from "@hr/api/core";
import type { PlatformRole } from "@hr/api/platform";
import { hasPermission, type Permission } from "@/lib/permissions";

export function envelope(data: unknown, status = 200) {
  return new Response(
    JSON.stringify({
      code: status === 200 ? "SUCCESS" : status === 409 ? "CONFLICT" : "INTERNAL_ERROR",
      message: status === 200 ? "" : "Server said no",
      errors: [],
      data,
      timestamp: "",
    }),
    { status, headers: { "Content-Type": "application/json" } },
  );
}

/** What the signed-in role can do, for `vi.mock("@/components/auth-provider")`. */
export function authFor(role: PlatformRole) {
  return { can: (p: Permission) => hasPermission(role, p) };
}

export function payment(over: Partial<PaymentOutput> = {}): PaymentOutput {
  return {
    id: "pay1",
    amount: 500000,
    paidAt: "2026-12-10T03:00:00Z",
    method: "bank_transfer",
    reference: "TRX-1",
    note: "",
    recordedBy: "user-1",
    reversed: false,
    createdAt: "2026-12-10T03:00:00Z",
    ...over,
  };
}

export function invoice(status: InvoiceStatus, over: Partial<InvoiceOutput> = {}): InvoiceOutput {
  const issued = status !== "draft";
  return {
    id: "inv1",
    number: issued ? "INV-2026-000001" : "",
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
    issueDate: issued ? "2026-12-01" : null,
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
    issuedAt: issued ? "2026-12-01T01:00:00Z" : null,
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
    createdAt: "2026-11-30T01:00:00Z",
    updatedAt: "2026-11-30T01:00:00Z",
    ...over,
  };
}

import { describe, expect, it } from "vitest";
import type { PlatformRole } from "@hr/api/platform";
import { invoice, payment } from "@/components/billing/test-utils";
import {
  canReversePayment,
  invoiceActions,
  localInputToInstant,
  manualInvoiceSchema,
  paymentSchema,
  priceVersionPhase,
  settingsSchema,
  subscriptionSchema,
  sumLines,
  taxOf,
  todayLocal,
  toLocalInput,
} from "./billing";
import { hasPermission, type Permission } from "./permissions";

const can = (role: PlatformRole) => (p: Permission) => hasPermission(role, p);

describe("invoiceActions: status x role matrix", () => {
  it("lets finance and super admin work a draft", () => {
    for (const role of ["finance", "super_admin"] as const) {
      expect(invoiceActions(invoice("draft"), can(role))).toEqual({
        edit: true,
        issue: true,
        void: true,
        recordPayment: false,
        markPaid: false,
        unmarkPaid: false,
        pdf: true,
      });
    }
  });

  it("locks an issued invoice but allows payment, and void only without payments", () => {
    expect(invoiceActions(invoice("issued"), can("finance"))).toEqual({
      edit: false,
      issue: false,
      void: true,
      recordPayment: true,
      markPaid: true,
      unmarkPaid: false,
      pdf: true,
    });
    const part = invoice("issued", { amountPaid: 100, balance: 1109900 });
    expect(invoiceActions(part, can("finance")).void).toBe(false);
    expect(invoiceActions(part, can("finance")).recordPayment).toBe(true);
  });

  it("offers only the PDF on a void invoice, and unmarking on a paid one", () => {
    for (const status of ["paid", "void"] as const) {
      expect(invoiceActions(invoice(status, { balance: 0 }), can("super_admin"))).toEqual({
        edit: false,
        issue: false,
        void: false,
        recordPayment: false,
        markPaid: false,
        unmarkPaid: status === "paid",
        pdf: true,
      });
    }
  });

  it("lets staff mark an expired checkout invoice paid", () => {
    const actions = invoiceActions(invoice("expired"), can("finance"));
    expect(actions.markPaid).toBe(true);
    expect(actions.recordPayment).toBe(false);
    expect(actions.void).toBe(false);
  });

  it("gives support nothing (they never reach billing)", () => {
    expect(invoiceActions(invoice("draft"), can("support"))).toEqual({
      edit: false,
      issue: false,
      void: false,
      recordPayment: false,
      markPaid: false,
      unmarkPaid: false,
      pdf: false,
    });
  });
});

describe("canReversePayment", () => {
  it("is super admin only, for a live payment on an issued or paid invoice", () => {
    const p = payment();
    expect(canReversePayment(invoice("paid"), p, can("super_admin"))).toBe(true);
    expect(canReversePayment(invoice("issued"), p, can("super_admin"))).toBe(true);
    expect(canReversePayment(invoice("paid"), p, can("finance"))).toBe(false);
    expect(
      canReversePayment(invoice("paid"), payment({ reversed: true }), can("super_admin")),
    ).toBe(false);
    expect(canReversePayment(invoice("void"), p, can("super_admin"))).toBe(false);
  });
});

describe("totals", () => {
  it("rounds tax half away from zero in whole rupiah", () => {
    expect(taxOf(1000000, 11)).toBe(110000);
    expect(taxOf(1005, 11)).toBe(111); // 110.55
    expect(taxOf(5, 10)).toBe(1); // 0.5 rounds up
    expect(taxOf(-5, 10)).toBe(-1);
    expect(taxOf(1000, 0)).toBe(0);
    expect(taxOf(1000000000000, 11.25)).toBe(112500000000);
  });

  it("sums lines with discounts and tax", () => {
    expect(
      sumLines(
        [
          { quantity: 1, unitPrice: 1000000 },
          { quantity: 3, unitPrice: 50000 },
          { quantity: 1, unitPrice: -150000 },
        ],
        11,
      ),
    ).toEqual({ subtotal: 1000000, taxAmount: 110000, total: 1110000 });
    expect(sumLines([{ quantity: Number.NaN, unitPrice: 5 }], Number.NaN)).toEqual({
      subtotal: 0,
      taxAmount: 0,
      total: 0,
    });
  });
});

describe("schemas", () => {
  const msgs = { amountMin: "min", amountMax: "max", paidAt: "when" };
  const base = { paidAt: "2026-12-10T10:00", method: "cash", reference: "", note: "" };

  it("rejects a payment above the balance or below one", () => {
    const schema = paymentSchema(1000, msgs);
    expect(schema.safeParse({ ...base, amount: 1000 }).success).toBe(true);
    const over = schema.safeParse({ ...base, amount: 1001 });
    expect(over.success).toBe(false);
    expect(over.error?.issues[0]?.message).toBe("max");
    expect(schema.safeParse({ ...base, amount: 0 }).error?.issues[0]?.message).toBe("min");
    expect(schema.safeParse({ ...base, amount: 10.5 }).success).toBe(false);
    expect(schema.safeParse({ ...base, amount: Number.NaN }).success).toBe(false);
  });

  it("needs a company, at least one line and a sane period for a manual invoice", () => {
    const ok = {
      tenantId: "t1",
      periodStart: "2026-12-01",
      periodEnd: "2026-12-31",
      dueDate: "",
      taxPercent: Number.NaN,
      notes: "",
      lines: [{ description: "Setup", quantity: 1, unitPrice: 1 }],
    };
    expect(manualInvoiceSchema.safeParse(ok).success).toBe(true);
    expect(manualInvoiceSchema.safeParse({ ...ok, tenantId: "" }).success).toBe(false);
    expect(manualInvoiceSchema.safeParse({ ...ok, lines: [] }).success).toBe(false);
    expect(manualInvoiceSchema.safeParse({ ...ok, periodEnd: "2026-11-30" }).success).toBe(false);
    expect(
      manualInvoiceSchema.safeParse({
        ...ok,
        lines: [{ description: "Discount", quantity: 1, unitPrice: -500 }],
      }).success,
    ).toBe(true);
    expect(
      manualInvoiceSchema.safeParse({
        ...ok,
        lines: [{ description: "x", quantity: 0, unitPrice: 1 }],
      }).success,
    ).toBe(false);
  });

  it("requires a reason when a subscription has a discount", () => {
    const sub = {
      tenantId: "t1",
      planId: "p1",
      billingCycle: "monthly",
      startDate: "2026-12-01",
      nextInvoiceDate: "",
      status: "active",
      customMonthlyPrice: Number.NaN,
      discountPercent: 10,
      discountReason: "",
      trialEndsAt: "",
    };
    expect(subscriptionSchema.safeParse(sub).success).toBe(false);
    expect(subscriptionSchema.safeParse({ ...sub, discountReason: "Partner" }).success).toBe(true);
    expect(subscriptionSchema.safeParse({ ...sub, discountPercent: 0 }).success).toBe(true);
  });

  it("validates the settings prefix and ranges", () => {
    const s = {
      sellerName: "Acme",
      sellerAddress: "",
      sellerTaxId: "",
      bankName: "",
      bankAccountNumber: "",
      bankAccountHolder: "",
      paymentInstructions: "",
      taxEnabled: true,
      taxPercent: 11,
      dueDays: 14,
      invoicePrefix: "INV",
    };
    expect(settingsSchema.safeParse(s).success).toBe(true);
    expect(settingsSchema.safeParse({ ...s, invoicePrefix: "IN-V" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...s, invoicePrefix: "" }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...s, taxPercent: 101 }).success).toBe(false);
    expect(settingsSchema.safeParse({ ...s, dueDays: 366 }).success).toBe(false);
  });
});

describe("price versions and dates", () => {
  it("tells current, upcoming and past versions apart", () => {
    expect(priceVersionPhase({ current: true, effectiveFrom: "2026-01-01" }, "2026-12-15")).toBe(
      "current",
    );
    expect(priceVersionPhase({ current: false, effectiveFrom: "2027-01-01" }, "2026-12-15")).toBe(
      "upcoming",
    );
    expect(priceVersionPhase({ current: false, effectiveFrom: "2025-01-01" }, "2026-12-15")).toBe(
      "past",
    );
  });

  it("formats browser-local dates and converts a datetime-local to an instant", () => {
    const d = new Date(2026, 11, 5, 9, 7);
    expect(todayLocal(d)).toBe("2026-12-05");
    expect(toLocalInput(d)).toBe("2026-12-05T09:07");
    expect(localInputToInstant("2026-12-05T09:07")).toBe(new Date(2026, 11, 5, 9, 7).toISOString());
  });
});

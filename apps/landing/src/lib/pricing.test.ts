import { describe, expect, it } from "vitest";
import { formatRupiah, formatRupiahShort } from "./format";
import { annualSavings, lowestOverage, lowestPerEmployee, paidPlans, plans } from "./pricing";

describe("pricing data", () => {
  it("keeps totals consistent with per-employee prices", () => {
    for (const p of paidPlans()) {
      expect(p.monthly.perEmployee * p.includedEmployees).toBe(p.monthly.total);
      expect(p.annual.perEmployee * p.includedEmployees).toBe(p.annual.totalPerMonth);
      expect(p.annual.totalPerMonth * 12).toBe(p.annual.billedYearly);
    }
  });

  it("computes the agreed yearly savings", () => {
    const byId = Object.fromEntries(paidPlans().map((p) => [p.id, annualSavings(p)]));
    expect(byId).toEqual({ starter: 600_000, basic: 1_200_000, growth: 1_800_000, pro: 3_600_000 });
  });

  it("derives the headline and overage hooks", () => {
    expect(lowestPerEmployee()).toBe(20_000);
    expect(lowestOverage()).toBe(23_000);
  });

  it("marks exactly one plan as popular", () => {
    expect(
      paidPlans()
        .filter((p) => p.popular)
        .map((p) => p.id),
    ).toEqual(["growth"]);
    expect(plans.map((p) => p.id)).toEqual([
      "gratis",
      "starter",
      "basic",
      "growth",
      "pro",
      "enterprise",
    ]);
  });
});

describe("format", () => {
  it("formats rupiah", () => {
    expect(formatRupiah(3_600_000)).toBe("Rp 3.600.000");
    expect(formatRupiahShort(20_000)).toBe("Rp 20rb");
    expect(formatRupiahShort(600_000)).toBe("Rp 600rb");
    expect(formatRupiahShort(1_200_000)).toBe("Rp 1,2jt");
    expect(formatRupiahShort(3_600_000)).toBe("Rp 3,6jt");
  });
});

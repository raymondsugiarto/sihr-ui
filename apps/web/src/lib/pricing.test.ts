import { describe, expect, it } from "vitest";
import { fillTemplate, formatRupiah, formatRupiahShort } from "./price-format";
import { annualSavings, lowestOverage, paidPlans, plans } from "./pricing";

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
    expect(byId).toEqual({
      starter: 600_000,
      basic: 1_200_000,
      growth: 1_800_000,
      pro: 3_600_000,
    });
  });

  it("derives the overage hook", () => {
    expect(lowestOverage()).toBe(23_000);
  });

  it("lists plans in order with Growth as the only popular plan", () => {
    expect(plans.map((p) => p.id)).toEqual([
      "gratis",
      "starter",
      "basic",
      "growth",
      "pro",
      "enterprise",
    ]);
    expect(
      paidPlans()
        .filter((p) => p.popular)
        .map((p) => p.id),
    ).toEqual(["growth"]);
  });
});

describe("price formatting", () => {
  it("formats full and compact rupiah per locale", () => {
    expect(formatRupiah(3_600_000)).toBe("Rp 3.600.000");
    expect(formatRupiahShort(20_000, "id")).toBe("Rp 20rb");
    expect(formatRupiahShort(20_000, "en")).toBe("Rp 20K");
    expect(formatRupiahShort(1_200_000, "id")).toBe("Rp 1,2jt");
    expect(formatRupiahShort(1_200_000, "en")).toBe("Rp 1.2M");
  });

  it("fills templates", () => {
    expect(fillTemplate("Hemat {amount}/tahun", { amount: "Rp 600rb" })).toBe(
      "Hemat Rp 600rb/tahun",
    );
    expect(fillTemplate("{missing}", {})).toBe("{missing}");
  });
});

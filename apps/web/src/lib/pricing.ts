/**
 * siHR plans and prices (IDR). Single source of truth for the pricing section: edit numbers here.
 * Plan wording (descriptions, feature lists) is bilingual and lives in `landing-copy.ts`.
 * Self-serve plans are paid via DOKU Virtual Account; Enterprise is contract pricing.
 */

export type BillingCycle = "monthly" | "annual";

export interface FreePlan {
  kind: "free";
  id: "gratis";
  name: string;
  maxEmployees: number;
}

export interface PaidPlan {
  kind: "paid";
  id: "starter" | "basic" | "growth" | "pro";
  name: string;
  /** Employees included in the base price. */
  includedEmployees: number;
  /** Ceiling including overage; beyond this the customer moves to Enterprise. */
  maxEmployeesWithOverage?: number;
  monthly: { perEmployee: number; total: number };
  annual: { perEmployee: number; totalPerMonth: number; billedYearly: number };
  /** Price per extra employee per month above `includedEmployees`. */
  overagePerEmployee: number;
  popular?: boolean;
}

export interface ContactPlan {
  kind: "contact";
  id: "enterprise";
  name: string;
  minEmployees: number;
}

export type Plan = FreePlan | PaidPlan | ContactPlan;
export type PaidPlanId = PaidPlan["id"];
export type PlanId = Plan["id"];

export const FREE_TRIAL_DAYS = 30;

export const plans: Plan[] = [
  { kind: "free", id: "gratis", name: "Gratis", maxEmployees: 5 },
  {
    kind: "paid",
    id: "starter",
    name: "Starter",
    includedEmployees: 10,
    monthly: { perEmployee: 35_000, total: 350_000 },
    annual: { perEmployee: 30_000, totalPerMonth: 300_000, billedYearly: 3_600_000 },
    overagePerEmployee: 35_000,
  },
  {
    kind: "paid",
    id: "basic",
    name: "Basic",
    includedEmployees: 20,
    monthly: { perEmployee: 30_000, total: 600_000 },
    annual: { perEmployee: 25_000, totalPerMonth: 500_000, billedYearly: 6_000_000 },
    overagePerEmployee: 30_000,
  },
  {
    kind: "paid",
    id: "growth",
    name: "Growth",
    includedEmployees: 50,
    monthly: { perEmployee: 25_000, total: 1_250_000 },
    annual: { perEmployee: 22_000, totalPerMonth: 1_100_000, billedYearly: 13_200_000 },
    overagePerEmployee: 25_000,
    popular: true,
  },
  {
    kind: "paid",
    id: "pro",
    name: "Pro",
    includedEmployees: 100,
    maxEmployeesWithOverage: 150,
    monthly: { perEmployee: 23_000, total: 2_300_000 },
    annual: { perEmployee: 20_000, totalPerMonth: 2_000_000, billedYearly: 24_000_000 },
    overagePerEmployee: 23_000,
  },
  { kind: "contact", id: "enterprise", name: "Enterprise", minEmployees: 151 },
];

export function paidPlans(list: Plan[] = plans): PaidPlan[] {
  return list.filter((p): p is PaidPlan => p.kind === "paid");
}

export function freePlan(list: Plan[] = plans): FreePlan | undefined {
  return list.find((p): p is FreePlan => p.kind === "free");
}

export function contactPlan(list: Plan[] = plans): ContactPlan | undefined {
  return list.find((p): p is ContactPlan => p.kind === "contact");
}

/** What a paid plan saves per year on annual billing vs paying monthly. */
export function annualSavings(plan: PaidPlan): number {
  return plan.monthly.total * 12 - plan.annual.billedYearly;
}

/** Lowest overage price ("extra employees from Rp X/person"). */
export function lowestOverage(list: Plan[] = plans): number {
  return Math.min(...paidPlans(list).map((p) => p.overagePerEmployee));
}

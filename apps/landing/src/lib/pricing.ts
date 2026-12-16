/**
 * siHR plans and prices (IDR). Single source of truth for the landing page: edit numbers here.
 * Self-serve plans are paid via DOKU Virtual Account; Enterprise is contract pricing.
 */

export type BillingCycle = "monthly" | "annual";

export interface FreePlan {
  kind: "free";
  id: "gratis";
  name: string;
  description: string;
  maxEmployees: number;
  features: string[];
}

export interface PaidPlan {
  kind: "paid";
  id: "starter" | "basic" | "growth" | "pro";
  name: string;
  description: string;
  /** Employees included in the base price. */
  includedEmployees: number;
  /** Hard ceiling including overage; beyond this the customer moves up (or to Enterprise). */
  maxEmployeesWithOverage?: number;
  monthly: { perEmployee: number; total: number };
  annual: { perEmployee: number; totalPerMonth: number; billedYearly: number };
  /** Price per extra employee per month above `includedEmployees`. */
  overagePerEmployee: number;
  /** Replaces the computed "Hemat Rp X/tahun" label on the annual view. */
  annualBadge?: string;
  popular?: boolean;
  features: string[];
}

export interface ContactPlan {
  kind: "contact";
  id: "enterprise";
  name: string;
  description: string;
  minEmployees: number;
  features: string[];
}

export type Plan = FreePlan | PaidPlan | ContactPlan;

const ALL_FEATURES = [
  "Absensi selfie + GPS",
  "Roster & shift",
  "Approval cuti, lembur & koreksi",
  "Laporan & export Excel/CSV",
];

export const FREE_TRIAL_DAYS = 30;

export const plans: Plan[] = [
  {
    kind: "free",
    id: "gratis",
    name: "Gratis",
    description: "Untuk usaha kecil yang baru mulai merapikan absensi.",
    maxEmployees: 5,
    features: ["Data karyawan", "Absensi selfie + GPS", "Tanpa batas waktu"],
  },
  {
    kind: "paid",
    id: "starter",
    name: "Starter",
    description: "Tim kecil dengan satu lokasi kerja.",
    includedEmployees: 10,
    monthly: { perEmployee: 35_000, total: 350_000 },
    annual: { perEmployee: 30_000, totalPerMonth: 300_000, billedYearly: 3_600_000 },
    overagePerEmployee: 35_000,
    features: ALL_FEATURES,
  },
  {
    kind: "paid",
    id: "basic",
    name: "Basic",
    description: "Usaha yang mulai punya shift dan beberapa atasan.",
    includedEmployees: 20,
    monthly: { perEmployee: 30_000, total: 600_000 },
    annual: { perEmployee: 25_000, totalPerMonth: 500_000, billedYearly: 6_000_000 },
    overagePerEmployee: 30_000,
    annualBadge: "Gratis 2 bulan",
    features: ALL_FEATURES,
  },
  {
    kind: "paid",
    id: "growth",
    name: "Growth",
    description: "Multi-cabang dengan roster dan approval berlapis.",
    includedEmployees: 50,
    monthly: { perEmployee: 25_000, total: 1_250_000 },
    annual: { perEmployee: 22_000, totalPerMonth: 1_100_000, billedYearly: 13_200_000 },
    overagePerEmployee: 25_000,
    popular: true,
    features: ALL_FEATURES,
  },
  {
    kind: "paid",
    id: "pro",
    name: "Pro",
    description: "Operasional besar dengan banyak lokasi dan shift.",
    includedEmployees: 100,
    maxEmployeesWithOverage: 150,
    monthly: { perEmployee: 23_000, total: 2_300_000 },
    annual: { perEmployee: 20_000, totalPerMonth: 2_000_000, billedYearly: 24_000_000 },
    overagePerEmployee: 23_000,
    features: ALL_FEATURES,
  },
  {
    kind: "contact",
    id: "enterprise",
    name: "Enterprise",
    description: "Lebih dari 150 karyawan, kontrak dan kebutuhan khusus.",
    minEmployees: 151,
    features: [
      "Harga kontrak sesuai jumlah karyawan",
      "Semua fitur paket berbayar",
      "Diskusi kebutuhan langsung dengan tim siHR",
    ],
  },
];

export function paidPlans(list: Plan[] = plans): PaidPlan[] {
  return list.filter((p): p is PaidPlan => p.kind === "paid");
}

/** What a paid plan saves per year on annual billing vs paying monthly. */
export function annualSavings(plan: PaidPlan): number {
  return plan.monthly.total * 12 - plan.annual.billedYearly;
}

/** Lowest per-employee price across paid plans (the "Mulai Rp X per karyawan" hook). */
export function lowestPerEmployee(list: Plan[] = plans): number {
  return Math.min(...paidPlans(list).map((p) => p.annual.perEmployee));
}

/** Lowest overage price ("Karyawan tambahan mulai Rp X/orang"). */
export function lowestOverage(list: Plan[] = plans): number {
  return Math.min(...paidPlans(list).map((p) => p.overagePerEmployee));
}

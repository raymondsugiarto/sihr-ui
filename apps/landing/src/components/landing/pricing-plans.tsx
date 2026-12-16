"use client";

import * as React from "react";
import { CheckIcon } from "lucide-react";
import { Badge } from "@hr/ui/components/badge";
import { cn } from "@hr/ui/lib/utils";
import { formatRupiah, formatRupiahShort } from "@/lib/format";
import type { BillingCycle, ContactPlan, FreePlan, PaidPlan } from "@/lib/pricing";
import { annualSavings, plans } from "@/lib/pricing";
import { siteConfig } from "@/lib/site-config";
import { CtaLink } from "./cta-link";

const CYCLES: { value: BillingCycle; label: string }[] = [
  { value: "monthly", label: "Bulanan" },
  { value: "annual", label: "Tahunan" },
];

/** Billing toggle + plan cards. The only client component on the page. */
export function PricingPlans() {
  const [cycle, setCycle] = React.useState<BillingCycle>("annual");
  const free = plans.find((p): p is FreePlan => p.kind === "free");
  const enterprise = plans.find((p): p is ContactPlan => p.kind === "contact");

  return (
    <>
      <div className="mt-8 flex flex-col items-center gap-2">
        <div
          role="group"
          aria-label="Periode tagihan"
          className="bg-background ring-foreground/10 inline-flex rounded-xl p-1 ring-1"
        >
          {CYCLES.map((c) => (
            <button
              key={c.value}
              type="button"
              aria-pressed={cycle === c.value}
              onClick={() => setCycle(c.value)}
              className={cn(
                "text-body focus-visible:ring-ring/50 h-11 min-w-28 rounded-lg px-4 font-medium transition-colors outline-none focus-visible:ring-3",
                cycle === c.value
                  ? "bg-primary text-primary-foreground"
                  : "text-text-muted hover:text-foreground",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
        <p className="text-small text-text-muted" aria-live="polite">
          {cycle === "annual"
            ? "Bayar tahunan, hemat hingga 2 bulan."
            : "Bayar per bulan, bisa berhenti kapan saja."}
        </p>
      </div>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) =>
          plan.kind === "paid" ? <PaidCard key={plan.id} plan={plan} cycle={cycle} /> : null,
        )}
      </ul>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {free ? <FreeCard plan={free} /> : null}
        {enterprise ? <EnterpriseCard plan={enterprise} /> : null}
      </div>
    </>
  );
}

interface CardShellProps {
  highlighted?: boolean;
  children: React.ReactNode;
}

function CardShell({ highlighted, children }: CardShellProps) {
  return (
    <li
      className={cn(
        "bg-card relative flex flex-col rounded-xl p-5 ring-1",
        highlighted ? "ring-primary shadow-lg ring-2" : "ring-foreground/10",
      )}
    >
      {children}
    </li>
  );
}

function FeatureList({ items }: { items: string[] }) {
  return (
    <ul className="text-body mt-5 space-y-2">
      {items.map((f) => (
        <li key={f} className="flex gap-2">
          <CheckIcon aria-hidden className="text-success mt-0.5 size-4 shrink-0" />
          {f}
        </li>
      ))}
    </ul>
  );
}

function FreeCard({ plan }: { plan: FreePlan }) {
  return (
    <BandCard
      title={plan.name}
      meta={`Rp 0 · hingga ${plan.maxEmployees} karyawan`}
      description={plan.description}
      features={plan.features}
      cta={
        <CtaLink size="lg" variant="outline" href={siteConfig.signupUrl} className="shrink-0">
          Daftar gratis
        </CtaLink>
      }
    />
  );
}

interface PaidCardProps {
  plan: PaidPlan;
  cycle: BillingCycle;
}

function PaidCard({ plan, cycle }: PaidCardProps) {
  const annual = cycle === "annual";
  const perEmployee = annual ? plan.annual.perEmployee : plan.monthly.perEmployee;
  const totalPerMonth = annual ? plan.annual.totalPerMonth : plan.monthly.total;
  const savingsLabel = plan.annualBadge ?? `Hemat ${formatRupiahShort(annualSavings(plan))}/tahun`;

  return (
    <CardShell highlighted={plan.popular}>
      {plan.popular ? (
        <Badge className="absolute -top-2.5 left-1/2 -translate-x-1/2">Paling Populer</Badge>
      ) : null}
      <h3 className="text-h3 font-semibold">{plan.name}</h3>
      <p className="text-small text-text-muted mt-1 min-h-9">{plan.description}</p>

      <p className="mt-5">
        <span className="text-h1 font-bold tabular-nums">{formatRupiahShort(perEmployee)}</span>
        <span className="text-small text-text-muted"> /karyawan/bulan</span>
      </p>
      <p className="text-small mt-1 tabular-nums">
        {formatRupiah(totalPerMonth)}/bulan untuk {plan.includedEmployees} karyawan
      </p>
      <p className="text-small text-text-muted min-h-9 tabular-nums">
        {annual ? `Ditagih ${formatRupiah(plan.annual.billedYearly)}/tahun` : "Ditagih bulanan"}
      </p>
      <div className="mt-2 min-h-6">
        {annual ? <Badge variant="success">{savingsLabel}</Badge> : null}
      </div>

      <CtaLink
        variant={plan.popular ? "default" : "outline"}
        href={siteConfig.signupUrl}
        className="mt-4 w-full"
      >
        Coba gratis {plan.name}
      </CtaLink>
      <FeatureList
        items={[
          ...plan.features,
          plan.maxEmployeesWithOverage
            ? `Hingga ${plan.maxEmployeesWithOverage} karyawan (tambahan ${formatRupiahShort(plan.overagePerEmployee)}/orang)`
            : `Karyawan tambahan ${formatRupiahShort(plan.overagePerEmployee)}/orang`,
        ]}
      />
    </CardShell>
  );
}

function EnterpriseCard({ plan }: { plan: ContactPlan }) {
  return (
    <BandCard
      title={plan.name}
      meta={`Lebih dari ${plan.minEmployees - 1} karyawan`}
      description={plan.description}
      features={plan.features}
      cta={
        <CtaLink size="lg" variant="secondary" href={siteConfig.contactUrl} className="shrink-0">
          Hubungi Kami
        </CtaLink>
      }
    />
  );
}

interface BandCardProps {
  title: string;
  /** Short line next to the title (price or headcount). */
  meta: string;
  description: string;
  features: string[];
  cta: React.ReactNode;
}

/** Wide card for the plans outside the paid grid (Gratis, Enterprise). */
function BandCard({ title, meta, description, features, cta }: BandCardProps) {
  return (
    <section
      aria-label={`Paket ${title}`}
      className="bg-card ring-foreground/10 flex flex-col gap-5 rounded-xl p-6 ring-1 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h3 className="text-h3 font-semibold">
          {title} <span className="text-body text-text-muted font-normal">· {meta}</span>
        </h3>
        <p className="text-body text-text-muted mt-1">{description}</p>
        <ul className="text-body mt-3 space-y-1.5">
          {features.map((f) => (
            <li key={f} className="flex gap-2">
              <CheckIcon aria-hidden className="text-success mt-0.5 size-4 shrink-0" />
              {f}
            </li>
          ))}
        </ul>
      </div>
      {cta}
    </section>
  );
}

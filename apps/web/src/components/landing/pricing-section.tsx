"use client";

import * as React from "react";
import { CheckCircle2Icon } from "lucide-react";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Card } from "@hr/ui/components/card";
import { cn } from "@hr/ui/lib/utils";
import { type LandingLocaleCopy, type PlanBandCopy, landingCopy } from "@/lib/landing-copy";
import { requestPilotPlan } from "@/lib/pilot-plan";
import { fillTemplate, formatRupiah, formatRupiahShort } from "@/lib/price-format";
import {
  type BillingCycle,
  type PaidPlan,
  type PlanId,
  annualSavings,
  contactPlan,
  freePlan,
  lowestOverage,
  paidPlans,
} from "@/lib/pricing";

type PricingCopy = LandingLocaleCopy["pricing"];

const CYCLES: BillingCycle[] = ["monthly", "annual"];

const ctaBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-center text-sm font-medium transition-colors";
const primaryCta = `${ctaBase} bg-primary text-primary-foreground hover:bg-primary/90`;
const outlineCta = `${ctaBase} border-border bg-background hover:bg-muted border`;

interface PilotCtaProps {
  plan: PlanId;
  planName: string;
  copy: PricingCopy;
  className: string;
}

/** Every pricing button leads to the guided-pilot form with its plan preselected. */
function PilotCta({ plan, planName, copy, className }: PilotCtaProps) {
  return (
    <a
      href="#pilot-form"
      onClick={() => requestPilotPlan(plan)}
      aria-label={fillTemplate(copy.ctaAriaLabel, { plan: planName })}
      className={className}
    >
      {copy.cta}
    </a>
  );
}

export function PricingSection() {
  const { locale } = useI18n();
  const copy = landingCopy[locale].pricing;
  const [cycle, setCycle] = React.useState<BillingCycle>("annual");
  const short = (v: number) => formatRupiahShort(v, locale);
  const free = freePlan();
  const enterprise = contactPlan();

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className="border-border bg-muted/30 scroll-mt-20 border-y py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2">
            <p className="text-primary text-xs font-semibold tracking-wider uppercase">
              {copy.kicker}
            </p>
            <h2 id="pricing-heading" className="text-h2 font-semibold tracking-tight sm:text-3xl">
              {copy.title}
            </h2>
            <p className="text-muted-foreground text-sm leading-relaxed">{copy.subhead}</p>
          </div>

          <div className="flex flex-col gap-1.5 lg:items-end">
            <div
              role="group"
              aria-label={copy.cycleLabel}
              className="border-border bg-background inline-flex w-fit items-center rounded-lg border p-1"
            >
              {CYCLES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCycle(c)}
                  aria-pressed={cycle === c}
                  className={cn(
                    "focus-visible:ring-ring/50 h-10 min-w-24 rounded-md px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-3",
                    cycle === c
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {copy.cycles[c]}
                </button>
              ))}
            </div>
            <p className="text-muted-foreground text-xs" aria-live="polite">
              {copy.cycleHint[cycle]}
            </p>
          </div>
        </div>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {paidPlans().map((plan) => (
            <PaidPlanCard key={plan.id} plan={plan} cycle={cycle} copy={copy} short={short} />
          ))}
        </ul>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {free ? (
            <PlanBand plan={free.id} band={copy.free} count={free.maxEmployees} copy={copy} />
          ) : null}
          {enterprise ? (
            <PlanBand
              plan={enterprise.id}
              band={copy.enterprise}
              count={enterprise.minEmployees - 1}
              copy={copy}
            />
          ) : null}
        </div>

        <div className="text-muted-foreground mt-6 space-y-1 text-xs leading-relaxed">
          <p>{fillTemplate(copy.overageNote, { price: short(lowestOverage()) })}</p>
          <p>{copy.paymentNote}</p>
        </div>
      </div>
    </section>
  );
}

interface PaidPlanCardProps {
  plan: PaidPlan;
  cycle: BillingCycle;
  copy: PricingCopy;
  /** Locale-aware compact rupiah formatter. */
  short: (value: number) => string;
}

function PaidPlanCard({ plan, cycle, copy, short }: PaidPlanCardProps) {
  const annual = cycle === "annual";
  const perEmployee = annual ? plan.annual.perEmployee : plan.monthly.perEmployee;
  const totalPerMonth = annual ? plan.annual.totalPerMonth : plan.monthly.total;
  const savings = fillTemplate(copy.savingsBadge, { amount: short(annualSavings(plan)) });
  const overage = plan.maxEmployeesWithOverage
    ? fillTemplate(copy.overageCapLine, {
        max: plan.maxEmployeesWithOverage,
        price: short(plan.overagePerEmployee),
      })
    : fillTemplate(copy.overageLine, { price: short(plan.overagePerEmployee) });

  return (
    <li className="flex">
      <Card
        className={cn(
          "bg-card flex w-full flex-col justify-between rounded-2xl border p-6 shadow-none ring-0",
          plan.popular ? "border-primary ring-primary/20 ring-2" : "border-border",
        )}
      >
        <div>
          <div className="flex min-h-6 items-center justify-between gap-2">
            <h3 className="text-lg font-semibold">{plan.name}</h3>
            {plan.popular ? <Badge variant="default">{copy.popular}</Badge> : null}
          </div>
          <p className="text-muted-foreground mt-1 min-h-8 text-xs">
            {copy.planDescriptions[plan.id]}
          </p>

          <div className="border-border my-5 border-y py-4">
            <p className="tabular-nums">
              <span className="text-2xl font-bold tracking-tight">{short(perEmployee)}</span>
              <span className="text-muted-foreground text-xs"> {copy.perEmployeeUnit}</span>
            </p>
            <p className="mt-1 text-xs tabular-nums">
              {fillTemplate(copy.totalLine, {
                total: formatRupiah(totalPerMonth),
                count: plan.includedEmployees,
              })}
            </p>
            <p className="text-muted-foreground text-xs tabular-nums">
              {annual
                ? fillTemplate(copy.billedYearly, {
                    amount: formatRupiah(plan.annual.billedYearly),
                  })
                : copy.billedMonthly}
            </p>
            <div className="mt-2 min-h-5">
              {annual ? <Badge variant="success">{savings}</Badge> : null}
            </div>
          </div>

          <ul className="space-y-2.5">
            {[...copy.paidFeatures, overage].map((feat) => (
              <li key={feat} className="flex items-start gap-2.5 text-sm">
                <CheckCircle2Icon aria-hidden className="text-primary mt-0.5 size-4 shrink-0" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>

        <PilotCta
          plan={plan.id}
          planName={plan.name}
          copy={copy}
          className={cn("mt-6 w-full", plan.popular ? primaryCta : outlineCta)}
        />
      </Card>
    </li>
  );
}

interface PlanBandProps {
  plan: PlanId;
  band: PlanBandCopy;
  /** Value for the `{count}` placeholder in `band.meta`. */
  count: number;
  copy: PricingCopy;
}

/** Wide card for the plans outside the paid grid (Free/Gratis, Enterprise). */
function PlanBand({ plan, band, count, copy }: PlanBandProps) {
  return (
    <Card className="border-border bg-card flex flex-col gap-5 rounded-2xl border p-6 shadow-none ring-0 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h3 className="text-lg font-semibold">
          {band.name}{" "}
          <span className="text-muted-foreground text-sm font-normal">
            · {fillTemplate(band.meta, { count })}
          </span>
        </h3>
        <p className="text-muted-foreground mt-1 text-sm">{band.description}</p>
        <ul className="mt-3 space-y-1.5">
          {band.features.map((f) => (
            <li key={f} className="flex items-start gap-2.5 text-sm">
              <CheckCircle2Icon aria-hidden className="text-primary mt-0.5 size-4 shrink-0" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </div>
      <PilotCta
        plan={plan}
        planName={band.name}
        copy={copy}
        className={cn("shrink-0 sm:max-w-56", outlineCta)}
      />
    </Card>
  );
}

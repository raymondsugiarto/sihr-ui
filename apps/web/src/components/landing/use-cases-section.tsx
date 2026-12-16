"use client";

import {
  CheckCircle2Icon,
  ShoppingBagIcon,
  StethoscopeIcon,
  TruckIcon,
  UtensilsIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useI18n } from "@hr/core/i18n";
import { Card } from "@hr/ui/components/card";
import { landingCopy } from "@/lib/landing-copy";

/** Icons in the same order as `useCases.items` (F&B, retail, clinics, logistics). */
const ICONS: LucideIcon[] = [UtensilsIcon, ShoppingBagIcon, StethoscopeIcon, TruckIcon];

/** Industry scenarios. Illustrative only: there are no customer logos or testimonials yet. */
export function UseCasesSection() {
  const { locale } = useI18n();
  const copy = landingCopy[locale].useCases;

  return (
    <section
      aria-labelledby="use-cases-heading"
      className="border-border bg-muted/30 border-t py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-primary text-xs font-semibold tracking-wider uppercase">
            {copy.kicker}
          </p>
          <h2 id="use-cases-heading" className="text-h2 font-semibold tracking-tight sm:text-3xl">
            {copy.title}
          </h2>
          <p className="text-muted-foreground text-sm leading-relaxed">{copy.subhead}</p>
        </div>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {copy.items.map((item, i) => {
            const Icon = ICONS[i] ?? CheckCircle2Icon;
            return (
              <li key={item.industry} className="flex">
                <Card className="border-border bg-card w-full rounded-2xl border p-5 shadow-none ring-0">
                  <span className="bg-primary/10 text-primary grid size-10 place-items-center rounded-xl">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <h3 className="mt-3 text-base font-semibold">{item.industry}</h3>
                  <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
                    {item.scenario}
                  </p>
                  <ul className="mt-3 space-y-1.5">
                    {item.points.map((point) => (
                      <li key={point} className="flex items-start gap-2 text-xs">
                        <CheckCircle2Icon
                          aria-hidden
                          className="text-success mt-0.5 size-3.5 shrink-0"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

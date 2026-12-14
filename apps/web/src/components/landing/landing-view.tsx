"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  CalculatorIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ClockIcon,
  FileTextIcon,
  LockIcon,
  MailIcon,
  MapPinIcon,
  ShieldCheckIcon,
  XCircleIcon,
} from "lucide-react";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@hr/ui/components/tabs";
import { cn } from "@hr/ui/lib/utils";
import { PilotRequestForm } from "@/components/landing/pilot-request-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { type FeatureTone, landingCopy } from "@/lib/landing-copy";

type Currency = "IDR" | "USD";

const TONE_BADGE_VARIANT: Record<FeatureTone, "success" | "warning" | "info" | "secondary"> = {
  success: "success",
  warning: "warning",
  info: "info",
  neutral: "secondary",
};

export function LandingView() {
  const { locale } = useI18n();
  const copy = landingCopy[locale];
  const [currency, setCurrency] = React.useState<Currency>("IDR");

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <SiteHeader />

      <main className="flex-1">
        {/* 1. Hero — Midnight Navy + signin-bg.jpg */}
        <section
          aria-labelledby="hero-heading"
          className="relative isolate overflow-hidden bg-slate-950 text-slate-50"
        >
          <Image
            src="/images/signin-bg.jpg"
            alt=""
            fill
            priority
            aria-hidden
            className="pointer-events-none object-cover object-center opacity-70"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/45 to-slate-950/90"
          />

          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:gap-12 lg:py-24">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-cyan-200 backdrop-blur-md">
                <span className="size-1.5 rounded-full bg-cyan-400" />
                <span>{copy.hero.pill}</span>
              </div>

              <h1
                id="hero-heading"
                className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.12]"
              >
                {copy.hero.h1}
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                {copy.hero.subhead}
              </p>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                <a
                  href="#pilot-form"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors"
                >
                  <span>{copy.hero.ctaPrimary}</span>
                  <ArrowRightIcon aria-hidden className="size-4" />
                </a>
                <a
                  href="/tools/sihr-roi-calculator.html"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/15"
                >
                  <CalculatorIcon aria-hidden className="size-4 text-cyan-300" />
                  <span>{copy.hero.ctaSecondary}</span>
                </a>
              </div>

              <p className="flex items-center gap-2 text-xs text-slate-300">
                <ShieldCheckIcon aria-hidden className="size-4 shrink-0 text-cyan-300" />
                <span>{copy.hero.trustMicro}</span>
              </p>

              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
                {copy.hero.kpis.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-xl border border-white/15 bg-slate-900/65 px-4 py-3 backdrop-blur-md"
                  >
                    <p className="text-xl font-bold text-white tabular-nums">{kpi.value}</p>
                    <p className="mt-0.5 text-xs text-slate-300">{kpi.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-center lg:col-span-5">
              <div className="w-full max-w-[300px] rounded-3xl border border-white/20 bg-slate-900/75 p-2.5 shadow-2xl backdrop-blur-md">
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-white">
                  <Image
                    src="/images/screen-today.png"
                    alt={copy.hero.phoneAlt}
                    width={1080}
                    height={1920}
                    className="h-auto w-full"
                    priority
                  />
                </div>
              </div>
              <p className="mt-3 max-w-xs text-center text-xs text-slate-300">
                {copy.hero.phoneCaption}
              </p>
            </div>
          </div>
        </section>

        {/* 2. Problem -> Solution Strip */}
        <section aria-labelledby="problem-heading" className="bg-background py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-primary text-xs font-semibold tracking-wider uppercase">
                {copy.problemSolution.kicker}
              </p>
              <h2 id="problem-heading" className="text-h2 font-semibold tracking-tight sm:text-3xl">
                {copy.problemSolution.title}
              </h2>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <Card className="border-border bg-muted/35 rounded-2xl border p-6 shadow-none ring-0">
                <CardHeader className="px-0 pt-0">
                  <Badge variant="destructive" className="w-fit">
                    {copy.problemSolution.beforeBadge}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3.5 px-0 pb-0">
                  {copy.problemSolution.beforeItems.map((item) => (
                    <div key={item} className="flex items-start gap-3">
                      <XCircleIcon aria-hidden className="text-danger mt-0.5 size-4 shrink-0" />
                      <p className="text-muted-foreground text-sm leading-relaxed">{item}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="border-primary/25 bg-card rounded-2xl border p-6 shadow-none ring-0">
                <CardHeader className="px-0 pt-0">
                  <Badge variant="success" className="w-fit">
                    {copy.problemSolution.afterBadge}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3.5 px-0 pb-0">
                  {copy.problemSolution.afterItems.map((item) => (
                    <div key={item} className="flex items-start gap-3">
                      <CheckCircle2Icon
                        aria-hidden
                        className="text-success mt-0.5 size-4 shrink-0"
                      />
                      <p className="text-foreground text-sm leading-relaxed">{item}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* 3. Three Purpose-Built Portals */}
        <section
          id="portals"
          aria-labelledby="portals-heading"
          className="border-border bg-muted/30 scroll-mt-20 border-y py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-primary text-xs font-semibold tracking-wider uppercase">
                {copy.portals.kicker}
              </p>
              <h2 id="portals-heading" className="text-h2 font-semibold tracking-tight sm:text-3xl">
                {copy.portals.title}
              </h2>
            </div>

            <Tabs defaultValue="employee" className="mt-8 gap-6">
              <TabsList className="h-auto w-full flex-wrap justify-start gap-1.5 rounded-xl p-1.5 sm:w-fit">
                {copy.portals.items.map((portal) => (
                  <TabsTrigger
                    key={portal.id}
                    value={portal.id}
                    className="h-9 flex-none rounded-lg px-3.5 py-1.5 text-xs sm:text-sm"
                  >
                    {portal.tab}
                  </TabsTrigger>
                ))}
              </TabsList>

              {copy.portals.items.map((portal) => (
                <TabsContent key={portal.id} value={portal.id}>
                  <Card className="border-border bg-card rounded-2xl border p-6 shadow-none ring-0 lg:p-8">
                    <div className="grid items-center gap-8 lg:grid-cols-12">
                      <div className="space-y-4 lg:col-span-5">
                        <Badge variant="info">{portal.audience}</Badge>
                        <h3 className="text-h2 font-semibold tracking-tight">{portal.headline}</h3>
                        <p className="text-muted-foreground text-sm leading-relaxed">
                          {portal.subhead}
                        </p>
                        <ul className="space-y-2.5 pt-1">
                          {portal.bullets.map((bullet) => (
                            <li key={bullet} className="flex items-start gap-2.5 text-sm">
                              <CheckCircle2Icon
                                aria-hidden
                                className="text-primary mt-0.5 size-4 shrink-0"
                              />
                              <span className="leading-relaxed">{bullet}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="border-border bg-muted/50 text-muted-foreground flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed">
                          <LockIcon aria-hidden className="text-primary mt-0.5 size-4 shrink-0" />
                          <span>{portal.privacyNote}</span>
                        </div>
                      </div>

                      <div className="lg:col-span-7">
                        <div className="border-border bg-muted/40 overflow-hidden rounded-xl border p-2 sm:p-3">
                          <Image
                            src={portal.imageSrc}
                            alt={portal.imageAlt}
                            width={portal.imageWidth}
                            height={portal.imageHeight}
                            className="h-auto w-full rounded-lg"
                          />
                        </div>
                      </div>
                    </div>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </section>

        {/* 4. Five MVP Capabilities + Geofence Diagram */}
        <section
          id="features"
          aria-labelledby="features-heading"
          className="bg-background scroll-mt-20 py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-primary text-xs font-semibold tracking-wider uppercase">
                {copy.features.kicker}
              </p>
              <h2
                id="features-heading"
                className="text-h2 font-semibold tracking-tight sm:text-3xl"
              >
                {copy.features.title}
              </h2>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {copy.features.items.map((feature, index) => (
                <Card
                  key={feature.title}
                  className={cn(
                    "border-border bg-card rounded-2xl border p-6 shadow-none ring-0",
                    index === 4 ? "md:col-span-2 lg:col-span-1" : "",
                  )}
                >
                  <CardHeader className="px-0 pt-0">
                    <Badge variant={TONE_BADGE_VARIANT[feature.tone]} className="mb-1.5">
                      {feature.chip}
                    </Badge>
                    <CardTitle className="text-base font-semibold">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="px-0 pb-0">
                    <p className="text-muted-foreground text-sm leading-relaxed">{feature.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="border-border bg-card mt-10 rounded-2xl border p-4 sm:p-6">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <Image
                  src="/images/geofence-flow.svg"
                  alt={copy.features.diagramAlt}
                  width={1200}
                  height={420}
                  className="h-auto w-full"
                />
              </div>
              <p className="text-muted-foreground mt-3 text-center text-xs">
                {copy.features.diagramCaption}
              </p>
            </div>
          </div>
        </section>

        {/* 5. ROI Calculator Callout */}
        <section aria-labelledby="roi-heading" className="bg-background pb-16 lg:pb-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="border-primary/20 bg-primary/5 rounded-2xl border p-6 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-8">
              <div className="max-w-2xl space-y-2">
                <p className="text-primary text-xs font-semibold tracking-wider uppercase">
                  {copy.roi.kicker}
                </p>
                <h2 id="roi-heading" className="text-h2 font-semibold tracking-tight">
                  {copy.roi.title}
                </h2>
                <p className="text-muted-foreground text-sm leading-relaxed">{copy.roi.body}</p>
              </div>
              <div className="mt-5 flex shrink-0 flex-col gap-2.5 sm:flex-row lg:mt-0">
                <a
                  href="/tools/sihr-roi-calculator.html"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors"
                >
                  <CalculatorIcon aria-hidden className="size-4" />
                  <span>{copy.roi.cta}</span>
                </a>
                <a
                  href="/tools/sihr-one-pager.html"
                  className="border-border bg-background hover:bg-muted inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors"
                >
                  <FileTextIcon aria-hidden className="size-4" />
                  <span>{copy.roi.secondaryCta}</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Transparent MVP Pricing */}
        <section
          id="pricing"
          aria-labelledby="pricing-heading"
          className="border-border bg-muted/30 scroll-mt-20 border-y py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl space-y-2">
                <p className="text-primary text-xs font-semibold tracking-wider uppercase">
                  {copy.pricing.kicker}
                </p>
                <h2
                  id="pricing-heading"
                  className="text-h2 font-semibold tracking-tight sm:text-3xl"
                >
                  {copy.pricing.title}
                </h2>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {copy.pricing.subhead}
                </p>
              </div>

              <div
                role="group"
                aria-label={copy.pricing.currencyLabel}
                className="border-border bg-background inline-flex w-fit items-center rounded-lg border p-1"
              >
                {(["IDR", "USD"] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    aria-pressed={currency === code}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                      currency === code
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-3">
              {copy.pricing.tiers.map((tier) => {
                const priceMain = currency === "IDR" ? tier.priceIdr : tier.priceUsd;
                const priceSub = currency === "IDR" ? tier.priceIdrAlt : tier.priceUsdAlt;

                return (
                  <Card
                    key={tier.name}
                    className={cn(
                      "bg-card flex flex-col justify-between rounded-2xl border p-6 shadow-none ring-0",
                      tier.recommended ? "border-primary ring-primary/20 ring-2" : "border-border",
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-semibold">{tier.name}</h3>
                        {tier.badge ? <Badge variant="default">{tier.badge}</Badge> : null}
                      </div>
                      <p className="text-muted-foreground mt-1 text-xs">{tier.target}</p>

                      <div className="border-border my-5 border-y py-4">
                        <p className="text-2xl font-bold tracking-tight tabular-nums">
                          {priceMain}
                        </p>
                        <p className="text-muted-foreground mt-0.5 text-xs tabular-nums">
                          {priceSub}
                        </p>
                      </div>

                      <ul className="space-y-2.5">
                        {tier.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5 text-sm">
                            <CheckCircle2Icon
                              aria-hidden
                              className="text-primary mt-0.5 size-4 shrink-0"
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <a
                      href="#pilot-form"
                      className={cn(
                        "mt-6 inline-flex h-10 w-full items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors",
                        tier.recommended
                          ? "bg-primary text-primary-foreground hover:bg-primary/90"
                          : "border-border bg-background hover:bg-muted border",
                      )}
                    >
                      {copy.pricing.tierCta}
                    </a>
                  </Card>
                );
              })}
            </div>

            <p className="text-muted-foreground mt-6 text-xs leading-relaxed">
              {copy.pricing.footnote}
            </p>
          </div>
        </section>

        {/* 7. Privacy-First Banner + FAQ */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="bg-background scroll-mt-20 py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl space-y-12 px-4 sm:px-6">
            <div className="border-border bg-card rounded-2xl border p-6 sm:p-8">
              <div className="grid items-center gap-6 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-8">
                  <div className="bg-info/15 text-info inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium">
                    <MapPinIcon aria-hidden className="size-3.5" />
                    <span>Privacy-Explicit Architecture</span>
                  </div>
                  <h2 className="text-h2 font-semibold tracking-tight">
                    {copy.privacyBanner.title}
                  </h2>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {copy.privacyBanner.body}
                  </p>
                  <div className="grid gap-2 pt-1 sm:grid-cols-2">
                    {copy.privacyBanner.highlights.map((item) => (
                      <div key={item} className="flex items-center gap-2 text-xs font-medium">
                        <ShieldCheckIcon aria-hidden className="text-success size-4 shrink-0" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex lg:col-span-4 lg:justify-end">
                  <Link
                    href="/privacy-policy"
                    className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-10 items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium transition-colors"
                  >
                    <span>{copy.privacyBanner.cta}</span>
                    <ArrowRightIcon aria-hidden className="size-4" />
                  </Link>
                </div>
              </div>
            </div>

            <div>
              <div className="max-w-2xl space-y-2">
                <p className="text-primary text-xs font-semibold tracking-wider uppercase">
                  {copy.faq.kicker}
                </p>
                <h2 id="faq-heading" className="text-h2 font-semibold tracking-tight sm:text-3xl">
                  {copy.faq.title}
                </h2>
              </div>

              <div className="mt-6 grid gap-3 md:grid-cols-2">
                {copy.faq.items.map((item) => (
                  <details
                    key={item.q}
                    className="group border-border bg-card open:ring-primary/20 rounded-xl border p-4 open:ring-1"
                  >
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-3 text-sm font-semibold">
                      <span>{item.q}</span>
                      <ChevronDownIcon
                        aria-hidden
                        className="text-muted-foreground mt-0.5 size-4 shrink-0 transition-transform group-open:rotate-180"
                      />
                    </summary>
                    <p className="text-muted-foreground mt-3 text-sm leading-relaxed">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 8. Pilot Request CTA — Midnight Navy + signin-bg.jpg */}
        <section
          id="pilot-form"
          aria-labelledby="pilot-heading"
          className="relative isolate scroll-mt-20 overflow-hidden bg-slate-950 py-16 text-slate-50 lg:py-20"
        >
          <Image
            src="/images/signin-bg.jpg"
            alt=""
            fill
            aria-hidden
            className="pointer-events-none object-cover object-bottom opacity-55"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/70 to-slate-950/95"
          />

          <div className="relative mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-cyan-200 backdrop-blur-md">
                <ClockIcon aria-hidden className="size-3.5" />
                <span>{copy.pilot.kicker}</span>
              </div>
              <h2
                id="pilot-heading"
                className="text-2xl font-bold tracking-tight text-white sm:text-3xl"
              >
                {copy.pilot.title}
              </h2>
              <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
                {copy.pilot.subhead}
              </p>
              <ul className="space-y-3">
                {copy.pilot.steps.map((step) => (
                  <li
                    key={step}
                    className="flex items-center gap-3 rounded-xl border border-white/15 bg-slate-900/65 px-4 py-3 text-sm text-white backdrop-blur-md"
                  >
                    <CheckCircle2Icon aria-hidden className="size-4 shrink-0 text-cyan-300" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
              <p className="flex items-center gap-2 text-xs text-slate-300">
                <MailIcon aria-hidden className="size-4 shrink-0 text-cyan-300" />
                <span>{copy.pilot.contactLine}</span>
              </p>
            </div>

            <div className="lg:col-span-7">
              <PilotRequestForm />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

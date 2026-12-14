"use client";

import Link from "next/link";
import { ArrowLeftIcon, CheckCircle2Icon, MailIcon, ShieldCheckIcon } from "lucide-react";
import { useI18n } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@hr/ui/components/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { privacyCopy } from "@/lib/landing-copy";
import { siteConfig } from "@/lib/site-config";

export function PrivacyPolicyView() {
  const { locale } = useI18n();
  const copy = privacyCopy[locale];

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <SiteHeader />

      <main className="bg-background flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Link
            href="/"
            className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
          >
            <ArrowLeftIcon aria-hidden className="size-4" />
            <span>{copy.backToHome}</span>
          </Link>

          <header className="border-border space-y-4 border-b pb-8">
            <Badge variant="info">{copy.eyebrow}</Badge>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{copy.title}</h1>
            <p className="text-muted-foreground max-w-2xl text-sm leading-relaxed sm:text-base">
              {copy.subtitle}
            </p>
            <div className="text-muted-foreground flex flex-wrap gap-x-6 gap-y-2 text-xs">
              <span>
                <strong className="text-foreground font-semibold">{copy.effectiveLabel}:</strong>{" "}
                {copy.effectiveDate}
              </span>
              <span>
                <strong className="text-foreground font-semibold">{copy.updatedLabel}:</strong>{" "}
                {copy.updatedDate}
              </span>
            </div>
          </header>

          {/* Plain-language commitment */}
          <Card className="border-primary/20 bg-primary/5 mt-8 rounded-2xl border p-6 shadow-none ring-0">
            <CardHeader className="px-0 pt-0">
              <div className="flex items-center gap-2">
                <ShieldCheckIcon aria-hidden className="text-primary size-5" />
                <CardTitle className="text-base font-semibold">{copy.quickSummaryTitle}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="grid gap-2.5 px-0 pb-0 sm:grid-cols-2">
              {copy.quickSummaryItems.map((item) => (
                <div key={item} className="flex items-start gap-2.5 text-xs leading-relaxed">
                  <CheckCircle2Icon aria-hidden className="text-success mt-0.5 size-4 shrink-0" />
                  <span className="text-foreground">{item}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Table of contents */}
          <nav
            aria-label={copy.tocTitle}
            className="border-border bg-muted/35 mt-8 rounded-2xl border p-5"
          >
            <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              {copy.tocTitle}
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {copy.sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="text-foreground hover:text-primary text-sm font-medium transition-colors"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Policy sections */}
          <div className="mt-10 space-y-10">
            {copy.sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-24 space-y-4">
                <h2 className="text-h2 font-semibold tracking-tight">{section.title}</h2>
                <div className="space-y-3">
                  {section.paragraphs.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="text-muted-foreground text-sm leading-relaxed sm:text-base"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                {section.bullets ? (
                  <ul className="border-border bg-card space-y-2.5 rounded-xl border p-5">
                    {section.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="text-muted-foreground flex items-start gap-2.5 text-sm leading-relaxed"
                      >
                        <span className="bg-primary mt-2 size-1.5 shrink-0 rounded-full" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {section.id === copy.dataTableSectionId ? (
                  <div className="border-border bg-card overflow-x-auto rounded-2xl border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="min-w-40 whitespace-normal">
                            {copy.dataTableHeaders.category}
                          </TableHead>
                          <TableHead className="min-w-52 whitespace-normal">
                            {copy.dataTableHeaders.data}
                          </TableHead>
                          <TableHead className="min-w-64 whitespace-normal">
                            {copy.dataTableHeaders.purpose}
                          </TableHead>
                          <TableHead className="min-w-32 whitespace-normal">
                            {copy.dataTableHeaders.optional}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {copy.dataTableRows.map((row) => (
                          <TableRow key={row.category}>
                            <TableCell className="align-top font-medium whitespace-normal">
                              {row.category}
                            </TableCell>
                            <TableCell className="text-muted-foreground align-top whitespace-normal">
                              {row.data}
                            </TableCell>
                            <TableCell className="text-muted-foreground align-top whitespace-normal">
                              {row.purpose}
                            </TableCell>
                            <TableCell className="align-top whitespace-normal">
                              <Badge variant="secondary" className="h-auto py-1 whitespace-normal">
                                {row.optional}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : null}
              </section>
            ))}

            {/* Contact Card */}
            <Card className="border-border bg-muted/40 rounded-2xl border p-6 shadow-none ring-0">
              <CardHeader className="px-0 pt-0">
                <CardTitle className="text-base font-semibold">{copy.contactCard.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 px-0 pb-0 text-sm">
                <p className="text-muted-foreground leading-relaxed">{copy.contactCard.body}</p>
                <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
                  <a
                    href={`mailto:${siteConfig.contactEmail}`}
                    className="text-primary inline-flex items-center gap-2 font-medium underline underline-offset-4"
                  >
                    <MailIcon aria-hidden className="size-4" />
                    <span>
                      {copy.contactCard.emailLabel}: {siteConfig.contactEmail}
                    </span>
                  </a>
                  <span className="text-muted-foreground text-xs">
                    {copy.contactCard.hoursLabel}: {copy.contactCard.hoursValue}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

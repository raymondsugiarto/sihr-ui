"use client";

import Image from "next/image";
import Link from "next/link";
import { MailIcon, SmartphoneIcon } from "lucide-react";
import { useI18n } from "@hr/core/i18n";
import { landingCopy } from "@/lib/landing-copy";
import { siteConfig } from "@/lib/site-config";

export function SiteFooter() {
  const { locale } = useI18n();
  const copy = landingCopy[locale];

  return (
    <footer className="border-border border-t bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <div className="inline-flex items-center gap-3">
              <Link href="/" aria-label="siHR Home" className="inline-flex rounded-md">
                <Image
                  src="/brand/sihr-logo-white.svg"
                  alt="siHR"
                  width={96}
                  height={40}
                  className="h-9 w-auto"
                />
              </Link>
              <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-xs font-medium text-cyan-300">
                {copy.footer.tagline}
              </span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">{copy.footer.summary}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="inline-flex items-center gap-2 text-sm text-slate-200 transition-colors hover:text-white"
              >
                <MailIcon aria-hidden className="size-4 text-blue-400" />
                <span>{siteConfig.contactEmail}</span>
              </a>
              <span className="text-slate-600">·</span>
              <span className="text-xs text-slate-400">{copy.footer.supportHours}</span>
            </div>
          </div>

          <div className="space-y-3 md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              {copy.footer.productHeading}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#portals" className="transition-colors hover:text-white">
                  {copy.nav.portals}
                </Link>
              </li>
              <li>
                <Link href="/#features" className="transition-colors hover:text-white">
                  {copy.nav.features}
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="transition-colors hover:text-white">
                  {copy.nav.pricing}
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition-colors hover:text-white">
                  {copy.nav.faq}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              {copy.footer.resourcesHeading}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/tools/sihr-roi-calculator.html"
                  target="_blank"
                  rel="noopener"
                  className="transition-colors hover:text-white"
                >
                  {copy.footer.roiCalculator}
                </a>
              </li>
              <li>
                <a
                  href="/tools/sihr-one-pager.html"
                  target="_blank"
                  rel="noopener"
                  className="transition-colors hover:text-white"
                >
                  {copy.footer.onePager}
                </a>
              </li>
              <li>
                <Link href="/#pilot-form" className="transition-colors hover:text-white">
                  {copy.nav.cta}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              {copy.footer.legalHeading}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/privacy-policy"
                  className="font-medium text-blue-400 hover:text-blue-300"
                >
                  {copy.footer.privacyPolicy}
                </Link>
              </li>
            </ul>

            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
              <div className="flex items-center gap-3">
                <Image
                  src="/brand/app-icon-512.png"
                  alt="siHR App Icon"
                  width={40}
                  height={40}
                  className="size-10 rounded-lg"
                />
                <div className="min-w-0">
                  {siteConfig.playStoreUrl ? (
                    <a
                      href={siteConfig.playStoreUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-white hover:text-blue-300"
                    >
                      <SmartphoneIcon aria-hidden className="size-4" />
                      <span>{copy.footer.playStoreLabel}</span>
                    </a>
                  ) : (
                    <p className="text-xs font-medium text-slate-200">
                      {copy.footer.playStorePending}
                    </p>
                  )}
                  <p className="text-xs text-slate-400">{copy.footer.appNote}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>{copy.footer.copyright}</p>
          <p>Jakarta, Indonesia (WIB, UTC+07:00)</p>
        </div>
      </div>
    </footer>
  );
}

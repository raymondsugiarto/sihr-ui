import type { Locale } from "@hr/core/locale";
import { siteConfig } from "./site-config";

export type FeatureTone = "success" | "warning" | "info" | "neutral";

export interface PortalShowcaseItem {
  id: "employee" | "merchant" | "admin";
  tab: string;
  audience: string;
  headline?: string;
  subhead: string;
  bullets: string[];
  privacyNote: string;
  imageSrc: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
}

export interface FeatureItem {
  title: string;
  chip: string;
  tone: FeatureTone;
  desc: string;
}

export interface PricingTier {
  name: string;
  target: string;
  priceIdr: string;
  priceIdrAlt: string;
  priceUsd: string;
  priceUsdAlt: string;
  recommended: boolean;
  badge?: string;
  features: string[];
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface LandingLocaleCopy {
  seo: {
    title: string;
    description: string;
  };
  nav: {
    portals: string;
    features: string;
    pricing: string;
    privacy: string;
    faq: string;
    cta: string;
    portalSignIn: string;
    home: string;
    switchTheme: string;
  };
  hero: {
    pill: string;
    h1: string;
    subhead: string;
    ctaPrimary: string;
    ctaSecondary: string;
    trustMicro: string;
    kpis: Array<{ value: string; label: string }>;
    phoneCaption: string;
    phoneAlt: string;
  };
  problemSolution: {
    kicker: string;
    title: string;
    beforeBadge: string;
    beforeItems: string[];
    afterBadge: string;
    afterItems: string[];
  };
  portals: {
    kicker: string;
    title: string;
    items: PortalShowcaseItem[];
  };
  features: {
    kicker: string;
    title: string;
    items: FeatureItem[];
    diagramCaption: string;
    diagramAlt: string;
  };
  roi: {
    kicker: string;
    title: string;
    body: string;
    cta: string;
    secondaryCta: string;
  };
  pricing: {
    kicker: string;
    title: string;
    subhead: string;
    footnote: string;
    currencyLabel: string;
    tiers: PricingTier[];
    tierCta: string;
  };
  privacyBanner: {
    title: string;
    body: string;
    cta: string;
    highlights: string[];
  };
  faq: {
    kicker: string;
    items: FaqItem[];
  };
  pilot: {
    kicker: string;
    title: string;
    subhead: string;
    steps: string[];
    contactLine: string;
    fields: {
      name: string;
      namePlaceholder: string;
      company: string;
      companyPlaceholder: string;
      email: string;
      emailPlaceholder: string;
      whatsapp: string;
      whatsappPlaceholder: string;
      teamSize: string;
      branches: string;
      notes: string;
      notesPlaceholder: string;
    };
    teamSizeOptions: string[];
    branchOptions: string[];
    submit: string;
    consent: string;
    privacyLinkLabel: string;
    successTitle: string;
    successBody: string;
    openEmailCta: string;
    copySummaryCta: string;
    copiedToast: string;
  };
  footer: {
    summary: string;
    productHeading: string;
    resourcesHeading: string;
    legalHeading: string;
    onePager: string;
    roiCalculator: string;
    privacyPolicy: string;
    playStoreLabel: string;
    playStorePending: string;
    supportHours: string;
    copyright: string;
  };
}

export interface PrivacyDataRow {
  category: string;
  data: string;
  purpose: string;
  optional: string;
}

export interface PrivacyLocaleCopy {
  seo: {
    title: string;
    description: string;
  };
  eyebrow: string;
  title: string;
  subtitle: string;
  effectiveLabel: string;
  effectiveDate: string;
  updatedLabel: string;
  updatedDate: string;
  tocTitle: string;
  backToHome: string;
  quickSummaryTitle: string;
  quickSummaryItems: string[];
  sections: Array<{
    id: string;
    title: string;
    paragraphs: string[];
    bullets?: string[];
  }>;
  dataTableHeaders: {
    category: string;
    data: string;
    purpose: string;
    optional: string;
  };
  dataTableRows: PrivacyDataRow[];
  dataTableSectionId: string;
  contactCard: {
    title: string;
    body: string;
    emailLabel: string;
    hoursLabel: string;
    hoursValue: string;
  };
}

export const landingCopy: Record<Locale, LandingLocaleCopy> = {
  en: {
    seo: {
      title: "siHR — Workforce Operations, Verified | GPS Attendance, Rosters & Approvals",
      description:
        "Multi-tenant HR SaaS for growing multi-branch teams. Sub-3-second GPS geofenced attendance, shift rostering, and unified leave/overtime approvals across iOS, Android, and Web—live in under 1 day.",
    },
    nav: {
      portals: "Portals",
      features: "Features",
      pricing: "Pricing",
      privacy: "Privacy",
      faq: "FAQ",
      cta: "Request Guided Pilot",
      portalSignIn: "Merchant Portal",
      home: "Home",
      switchTheme: "Toggle color theme",
    },
    hero: {
      pill: "Workforce Operations, Verified",
      h1: "Replace Attendance Spreadsheets & Chat Approvals with Calm, Verified Clarity.",
      subhead:
        "Multi-tenant GPS geofenced attendance, shift rostering, and unified leave/overtime approvals across iOS, Android, and Web—live in under 1 day, without biometric hardware or payroll bloat.",
      ctaPrimary: "Request 14-Day Guided Pilot",
      ctaSecondary: "Estimate Time Saved (ROI Calculator)",
      trustMicro: "GPS read only at clock-in/out · Strict tenant_id isolation · Bilingual EN + ID",
      kpis: [
        { value: "< 1 Day", label: "Setup to first clock-in" },
        { value: "≥ 80%", label: "30-day employee adoption target" },
        { value: "< 24 Hours", label: "Median approval turnaround" },
      ],
      phoneCaption:
        "Employee Portal (Android & iOS) · Location is read only when you tap Clock in.",
      phoneAlt:
        "siHR Employee Portal Today screen showing the one-tap Clock in button and foreground-only GPS privacy note.",
    },
    problemSolution: {
      kicker: "Why Teams Switch to siHR",
      title: "Stop chasing WhatsApp threads before every payroll cut-off.",
      beforeBadge: "Before · Spreadsheets & Chat",
      beforeItems: [
        "Unverified branch presence: WhatsApp check-ins, paper logs, and costly fingerprint machines per outlet.",
        "Fragile weekly rosters: Copy-pasting Excel shift tables creates accidental overlaps and leave conflicts.",
        "Cut-off reconciliation chaos: Hours lost tracking remaining leave quotas, missed clock-outs, and manual overtime tallies.",
      ],
      afterBadge: "With siHR · Verified & Calm",
      afterItems: [
        "Server-verified GPS geofencing: Sub-3-second mobile clock-in on employees' existing iOS & Android phones—zero new hardware.",
        "Conflict-checked shift planner: Copy previous week, reuse recurring templates, handle cross-midnight (+1) shifts, and flag conflicts.",
        "Unified queue + payroll-ready export: Approve exceptions in seconds and export clean CSV/Excel attendance and overtime summaries.",
      ],
    },
    portals: {
      kicker: "Three Purpose-Built Portals",
      title: "One platform, three clean surfaces tailored to every role.",
      items: [
        {
          id: "employee",
          tab: "Employee Portal (Mobile)",
          audience: "For Employees & Approvers · iOS 14+ & Android 8+",
          headline: "Your workday, clear in one tap.",
          subhead:
            "Clock in under 3 seconds, check your live shift roster, and submit leave, overtime, or correction requests calmly from your phone.",
          bullets: [
            "One-tap 168 px hero clock action with immediate in-range auto-approval and server-authoritative timestamps.",
            "Calm out-of-range flow: submit a written reason as Pending approval without being locked out.",
            "Always-current shift roster showing shifts, day offs, public holidays, and cross-midnight (+1) indicators.",
            "Transparent leave balances with optional supporting attachments, pending cancellations, and missed-clock correction requests.",
          ],
          privacyNote:
            'Privacy-explicit: "Your location is read only when you tap the button." Sign in with your 4–12 character Company code.',
          imageSrc: "/images/hero-mobile-showcase.png",
          imageAlt:
            "Three screens of the siHR Employee Mobile App: Attendance history, Today clock-in, and Employee profile.",
          imageWidth: 1200,
          imageHeight: 900,
        },
        {
          id: "merchant",
          tab: "HR Merchant Portal (Web)",
          audience: "For Tenant Admin, HR & Managers",
          headline: "One calm command center for people, geofences, shifts, and approvals.",
          subhead:
            "Manage every branch from an operational workspace isolated strictly to your company—complete with Leaflet geofence maps and CSV/Excel exports.",
          bullets: [
            "Employee directory CRUD, bulk CSV/Excel import, invite activation links, and clean termination deactivation.",
            "Map-verified work locations: configure center lat/lng and radius (meters) and inspect clock-in pins on Leaflet maps.",
            "Weekly & monthly roster matrix with 8 shift color presets, cross-midnight shifts, copy previous week, and conflict warnings.",
            "Unified Approval Inbox for out-of-range attendance, corrections, leave, and overtime—with clean CSV/Excel exports for payroll input.",
          ],
          privacyNote:
            "Strict role permissions and full audit logs scoped strictly to your company workspace.",
          imageSrc: "/images/portal-merchant.svg",
          imageAlt:
            "HR Merchant Portal showing Jakarta HQ Leaflet geofence radius, 7-day shift roster with cross-midnight shifts, and Unified Approval Inbox.",
          imageWidth: 1200,
          imageHeight: 760,
        },
        {
          id: "admin",
          tab: "HR SaaS Admin (Platform)",
          audience: "For Platform Operators & Multi-Entity Groups",
          subhead:
            "Provision company workspaces, assign plans and seat limits, and audit every platform action while strictly protecting tenant employee privacy.",
          bullets: [
            "Tenant lifecycle governance across Trial, Active, Suspended, and Terminated states with max-employee caps.",
            "Manual plan assignment, aggregate tenant usage/MAU stats, and platform-wide maintenance announcements.",
            "Zero default employee PII access for Super Admin, Support, and Finance platform roles.",
            "Mandatory 2FA and consent-based, time-limited support impersonation permanently recorded in audit logs.",
          ],
          privacyNote:
            "Platform operators see aggregate counts only unless explicit time-limited impersonation consent is granted.",
          imageSrc: "/images/portal-admin.svg",
          imageAlt:
            "HR SaaS Admin governance console showing tenant plan caps, platform audit logs, and zero default access to employee PII.",
          imageWidth: 1200,
          imageHeight: 760,
        },
      ],
    },
    features: {
      kicker: "Product capabilities & roadmap",
      title: "Everything siHR does today—and everything we are building next.",
      items: [
        {
          title: "Multi-Tenant Workspace & Company Code",
          chip: "Available",
          tone: "success",
          desc: "Self-serve sign-up with a 4–12 character Company code, a guided trial, and strict tenant_id isolation enforced at the data layer.",
        },
        {
          title: "Roles, Invites & Secure Sign-In",
          chip: "Available",
          tone: "success",
          desc: "Tenant Admin, HR, Manager, and Employee roles, invite links, password reset, rotating refresh tokens, and separate sign-in for each portal.",
        },
        {
          title: "Employee Records & Master Data",
          chip: "Available",
          tone: "success",
          desc: "Profiles, employment details, departments, positions, work locations, reporting lines, and one-click deactivation when someone leaves.",
        },
        {
          title: "CSV Import/Export & Documents",
          chip: "Available",
          tone: "success",
          desc: "Onboard a whole branch with validated CSV import, export employee lists, and attach ID or contract documents to each record.",
        },
        {
          title: "Server-Side GPS Geofencing",
          chip: "Available",
          tone: "success",
          desc: "Coordinates, GPS accuracy, and authoritative server time are validated with Haversine distance against branch radiuses. In-range clock-ins auto-approve in under 3 seconds.",
        },
        {
          title: "Calm Out-of-Range Workflow",
          chip: "Available",
          tone: "success",
          desc: "Field teams are never locked out. Out-of-range clock-ins record with a mandatory reason and GPS pin, then route to the manager's approval inbox with map context.",
        },
        {
          title: "Anti-Fraud Controls",
          chip: "Available",
          tone: "success",
          desc: "Mock-location detection, low GPS accuracy thresholds, and optional one-device-per-account binding protect attendance integrity.",
        },
        {
          title: "Attendance Corrections",
          chip: "Available",
          tone: "success",
          desc: "Forgot to clock in? Employees file a correction request that goes through the same approval flow and leaves an audit trail.",
        },
        {
          title: "Attendance Records, Maps & Exports",
          chip: "Available",
          tone: "success",
          desc: "Daily and monthly attendance lists with late, early-leave, and absent status, a clock-in map, and CSV/Excel export.",
        },
        {
          title: "Cross-Midnight Shift Rostering",
          chip: "Available",
          tone: "success",
          desc: "Shift templates with colors, breaks, and cross-midnight support. Copy last week, bulk-assign, apply recurring patterns, mark holidays, and catch overlaps before publishing.",
        },
        {
          title: "Leave Management",
          chip: "Available",
          tone: "success",
          desc: "Paid and unpaid leave types, half-day requests, attachments, balances that deduct and restore automatically, approvals, and a team leave calendar.",
        },
        {
          title: "Overtime Requests & Rules",
          chip: "Available",
          tone: "success",
          desc: "Employees request overtime, managers approve, and rules for minimum duration, daily and monthly caps, and rounding keep it consistent. Monthly summaries export as payroll input.",
        },
        {
          title: "Employee Mobile App",
          chip: "Available",
          tone: "success",
          desc: "Android and iOS app for clock in/out, attendance history, roster, leave, overtime, and a limited self-service profile.",
        },
        {
          title: "Audit Trail",
          chip: "Available",
          tone: "success",
          desc: "Approvals and key profile changes are recorded, so every decision can be traced to who made it and when.",
        },
        {
          title: "SaaS Admin Portal",
          chip: "Available",
          tone: "success",
          desc: "Manage tenants across trial, active, suspended, and terminated states, assign plans and employee caps, manage platform staff, and review a platform audit log.",
        },
        {
          title: "Unified Approval Inbox",
          chip: "Available",
          tone: "success",
          desc: "One queue for leave, overtime, out-of-range attendance, and corrections, so approvers work from a single place.",
        },
        {
          title: "Push, Email & In-App Notifications",
          chip: "In development",
          tone: "warning",
          desc: "Alerts for submissions, approvals, and roster publishing on mobile, email, and inside the app.",
        },
        {
          title: "Offline Clock-In & Sync",
          chip: "In development",
          tone: "warning",
          desc: "Queue a clock-in on the phone when there is no signal and sync it later, clearly flagged as offline.",
        },
        {
          title: "Dashboards & Reports",
          chip: "Available",
          tone: "success",
          desc: "Headcount, today's attendance, late list, pending approvals, and leave and overtime summaries, with CSV/Excel export.",
        },
        {
          title: "Consented Support Impersonation",
          chip: "In development",
          tone: "warning",
          desc: "Platform support can sign in as a tenant only with the tenant's consent, for a limited time, with every step logged.",
        },
        {
          title: "Platform Security Hardening",
          chip: "In development",
          tone: "warning",
          desc: "Mandatory 2FA, an IP allowlist, and stricter sessions for platform staff.",
        },
        {
          title: "Announcements & Feature Flags",
          chip: "In development",
          tone: "warning",
          desc: "Broadcast maintenance notices and release notes to tenants, and switch features on or off per plan.",
        },
        {
          title: "Leave Accrual & HR Second Level",
          chip: "In development",
          tone: "warning",
          desc: "Rule-based leave accrual and an optional HR second approval level after the direct manager.",
        },
        {
          title: "Billing & Invoices",
          chip: "In development",
          tone: "warning",
          desc: "Plans, invoices, usage, and manual payment confirmation, followed by self-serve payment gateway checkout.",
        },
        {
          title: "Payroll",
          chip: "Planned",
          tone: "info",
          desc: "Salary calculation, income tax, and social security, built on the attendance, leave, and overtime data already in siHR.",
        },
        {
          title: "Shift Swap & Auto-Scheduling",
          chip: "Planned",
          tone: "info",
          desc: "Employees swap shifts with approval, and the roster fills itself from rules and availability.",
        },
        {
          title: "Face Recognition, Wi-Fi & BLE Attendance",
          chip: "Planned",
          tone: "info",
          desc: "More ways to verify presence: face recognition, Wi-Fi, and Bluetooth beacons alongside GPS.",
        },
        {
          title: "SSO, Custom Roles & Custom Domains",
          chip: "Planned",
          tone: "info",
          desc: "Single sign-on per company, roles you define yourself, and your own domain for the portal.",
        },
        {
          title: "Custom Multi-Level Workflows",
          chip: "Planned",
          tone: "info",
          desc: "Build approval chains with as many levels and conditions as your company needs.",
        },
        {
          title: "Advanced Analytics & Org Chart",
          chip: "Planned",
          tone: "info",
          desc: "Trends across attendance, leave, and overtime, plus an interactive organization chart.",
        },
        {
          title: "HRIS & Accounting Integrations",
          chip: "Planned",
          tone: "info",
          desc: "Native connectors to other HR and accounting systems, so data flows without exports.",
        },
      ],
      diagramCaption:
        "How one clock-in tap flows from mobile GPS check to clean monthly CSV/Excel payroll-input export.",
      diagramAlt:
        "Diagram of siHR clock-in verification: foreground GPS tap, server Haversine check, instant approval or pending reason, and CSV/Excel payroll-input export.",
    },
    roi: {
      kicker: "2-Minute Time & Cost Estimator",
      title: "How many HR hours disappear into attendance Excel & WhatsApp each month?",
      body: "Plug in your employee count, branch count, and weekly reconciliation hours to estimate recoverable admin time and hardware savings—in IDR or USD.",
      cta: "Open siHR ROI Calculator",
      secondaryCta: "View Product One-Pager",
    },
    pricing: {
      kicker: "Transparent Packaging",
      title: "Start with a 14-day guided pilot across 1–2 branches.",
      subhead:
        "All plans are provisioned manually by our onboarding team via the SaaS Admin Portal—no surprise hardware fees or automated billing traps.",
      footnote:
        "*Pricing shown reflects our current launch packages. Subscription plans and employee seat limits are assigned directly during guided onboarding (self-serve payment gateway checkout is on our roadmap).",
      currencyLabel: "Currency",
      tierCta: "Start 14-Day Pilot",
      tiers: [
        {
          name: "Starter",
          target: "Up to 25 employees · 1–2 locations",
          priceIdr: "Rp 350.000 / mo",
          priceIdrAlt: "flat, or Rp 15.000 / employee / mo",
          priceUsd: "$25 / mo",
          priceUsdAlt: "flat",
          recommended: false,
          features: [
            "GPS geofence attendance (iOS & Android)",
            "Shift master & basic roster",
            "Leave & overtime approval workflows",
            "Employee Mobile App + HR Merchant Portal",
          ],
        },
        {
          name: "Growth",
          target: "26–250 employees · Multi-branch",
          priceIdr: "Rp 12.500",
          priceIdrAlt: "/ employee / month",
          priceUsd: "$1.25",
          priceUsdAlt: "/ user / month",
          recommended: true,
          badge: "Recommended",
          features: [
            "Everything in Starter + multi-branch geofences",
            "Recurring roster templates & copy previous week",
            "Mock-location check & 1-device binding",
            "Bulk CSV/Excel import & payroll-input exports",
          ],
        },
        {
          name: "Enterprise / Multi-Tenant",
          target: "250+ employees or multi-entity groups",
          priceIdr: "Starts Rp 3.500.000 / mo",
          priceIdrAlt: "Custom volume pricing",
          priceUsd: "$250+ / mo",
          priceUsdAlt: "Custom volume pricing",
          recommended: false,
          features: [
            "Dedicated < 1 day assisted onboarding",
            "Custom tenant seat limits & multi-entity setup",
            "Priority WIB support SLA",
            "Consent-based audited support assistance",
          ],
        },
      ],
    },
    privacyBanner: {
      title: "Built for Employee Trust—Not 24/7 Surveillance.",
      body: "siHR collects precise GPS coordinates strictly at the moment an employee taps Clock in or Clock out. There is zero continuous background location tracking, zero advertising SDKs, and strict per-company tenant_id isolation. Even platform administrators have zero default access to employee PII.",
      cta: "Read Full Privacy Policy",
      highlights: [
        "Foreground GPS only at clock-in/out tap",
        "Zero background tracking or ad SDKs",
        "Per-company tenant_id isolation",
        "Employer-managed deletion & UU PDP aligned",
      ],
    },
    faq: {
      kicker: "Frequently Asked Questions",
      items: [
        {
          q: "Does siHR track employee GPS locations continuously after work hours?",
          a: "No. Location permission (foreground only) is triggered strictly when an employee taps Clock in or Clock out, accompanied by an explicit consent notice. siHR never requests or runs background location tracking.",
        },
        {
          q: "Does siHR calculate monthly salaries, PPh 21, or BPJS?",
          a: "Not yet—payroll is on our roadmap. Today siHR focuses on accurate attendance verification, shift scheduling, leave balances, and overtime rules. It exports clean daily/monthly attendance and approved overtime summaries in CSV/Excel as payroll-ready inputs for your existing payroll workflow or accountant.",
        },
        {
          q: "Do we need face recognition or branch fingerprint hardware?",
          a: "No. Face recognition and biometric integrations are on our roadmap, but you do not need them today. Employees clock in on their existing Android 8+ or iOS 14+ phones, while siHR protects integrity via server-side Haversine geofencing, mock-location checks, GPS accuracy thresholds, and optional 1-device-per-account binding.",
        },
        {
          q: "What happens if field staff or technicians clock in outside the office geofence?",
          a: "They are never locked out. An out-of-range clock-in is saved with status Pending approval, prompting a short written reason. Managers review and approve or reject it in one unified inbox alongside the GPS map pin.",
        },
        {
          q: "How is our company's employee data separated from other companies?",
          a: "Every record carries a tenant_id enforced at the data layer, and authentication tokens derive tenant identity strictly from the server. Platform operators have zero default access to employee PII; any technical support impersonation requires explicit tenant consent, is time-limited, and is permanently audited.",
        },
        {
          q: "How fast can we launch, and how do employees sign in?",
          a: "Most companies go from setup to first verified clock-in in under 1 day: import employees via CSV/Excel, drop pins for each work location, assign shifts, and share invite links. Employees sign in once with your 4–12 character Company code, work email, and password.",
        },
      ],
    },
    pilot: {
      kicker: "Guided Onboarding",
      title: "Ready to Go Live Across All Branches in Under 1 Day?",
      subhead:
        "Request a 14-day guided pilot. Share your branch count and team size—we will help configure your Company code, geofences, and initial CSV import.",
      steps: [
        "1. Share your branch list & CSV roster",
        "2. Receive your Company code & Merchant Portal",
        "3. First verified mobile clock-in in < 1 day",
      ],
      contactLine: `${siteConfig.contactEmail} · Mon–Fri 09:00–18:00 WIB (UTC+07:00)`,
      fields: {
        name: "Your Name",
        namePlaceholder: "e.g. Budi Santoso",
        company: "Company Name",
        companyPlaceholder: "e.g. PT Acme Nusantara",
        email: "Work Email",
        emailPlaceholder: "budi@company.com",
        whatsapp: "WhatsApp Number (optional)",
        whatsappPlaceholder: "+62 812-xxxx-xxxx",
        teamSize: "Team Size",
        branches: "Work Locations / Branches",
        notes: "Current attendance setup (optional)",
        notesPlaceholder: "e.g. Moving from Excel & WhatsApp across 4 outlets",
      },
      teamSizeOptions: [
        "1–25 employees",
        "26–100 employees",
        "101–250 employees",
        "250+ employees",
      ],
      branchOptions: ["1–2 branches", "3–5 branches", "6–15 branches", "16+ branches"],
      submit: "Request 14-Day Guided Pilot",
      consent: "By submitting, you agree we may contact you regarding your siHR pilot under our",
      privacyLinkLabel: "Privacy Policy",
      successTitle: "Pilot brief ready to send",
      successBody: `Send your pre-filled pilot brief directly to ${siteConfig.contactEmail} or copy the summary below—our onboarding team responds within 1 business day (WIB).`,
      openEmailCta: `Open Email to ${siteConfig.contactEmail}`,
      copySummaryCta: "Copy Pilot Summary",
      copiedToast: "Pilot brief copied to clipboard.",
    },
    footer: {
      summary:
        "Calm, location-verified workforce operations for multi-branch teams. Built for Android, iOS, and Web.",
      productHeading: "Platform",
      resourcesHeading: "Tools & Assets",
      legalHeading: "Privacy & Trust",
      onePager: "Product One-Pager",
      roiCalculator: "ROI Calculator",
      privacyPolicy: "Privacy Policy",
      playStoreLabel: "Get siHR on Google Play",
      playStorePending: "Android 8+ & iOS 14+ Employee App",
      supportHours: "Mon–Fri 09:00–18:00 WIB (UTC+07:00)",
      copyright: "© 2026 siHR. Workforce Operations, Verified.",
    },
  },
  id: {
    seo: {
      title: "siHR — Operasional Tenaga Kerja, Terverifikasi | Absensi GPS, Shift & Cuti",
      description:
        "Platform SaaS HR multi-tenant untuk tim multi-cabang. Absensi GPS geofence < 3 detik, jadwal shift, dan persetujuan cuti/lembur terpadu di iOS, Android, dan Web—aktif kurang dari 1 hari.",
    },
    nav: {
      portals: "Portal",
      features: "Fitur",
      pricing: "Harga",
      privacy: "Privasi",
      faq: "FAQ",
      cta: "Ajukan Pilot Terpandu",
      portalSignIn: "Portal HR",
      home: "Beranda",
      switchTheme: "Ubah tema warna",
    },
    hero: {
      pill: "Operasional Tenaga Kerja, Terverifikasi",
      h1: "Gantikan Spreadsheet Absensi & Chat Izin dengan Operasional yang Tenang dan Terverifikasi.",
      subhead:
        "Absensi GPS geofence multi-tenant, jadwal shift, dan kotak masuk persetujuan cuti/lembur di iOS, Android, dan Web—siap pakai kurang dari 1 hari, tanpa mesin biometrik atau kerumitan payroll.",
      ctaPrimary: "Ajukan Pilot Terpandu 14 Hari",
      ctaSecondary: "Hitung Estimasi Hemat Waktu",
      trustMicro: "GPS hanya dibaca saat absen · Isolasi data tenant_id ketat · Dwibahasa EN + ID",
      kpis: [
        { value: "< 1 Hari", label: "Dari setup hingga absen pertama" },
        { value: "≥ 80%", label: "Target adopsi aplikasi 30 hari" },
        { value: "< 24 Jam", label: "Median waktu persetujuan" },
      ],
      phoneCaption:
        "Portal Karyawan (Android & iOS) · Lokasi hanya dibaca saat tombol Absen ditekan.",
      phoneAlt:
        "Layar Hari Ini Portal Karyawan siHR yang menampilkan tombol Absen masuk satu ketukan dan catatan privasi GPS saat tombol ditekan.",
    },
    problemSolution: {
      kicker: "Mengapa Tim Beralih ke siHR",
      title: "Berhenti mengejar riwayat chat WhatsApp setiap menjelang cut-off.",
      beforeBadge: "Sebelum · Spreadsheet & Chat",
      beforeItems: [
        "Kehadiran cabang sulit diverifikasi: laporan chat WhatsApp, log kertas, dan mesin sidik jari cabang yang mahal.",
        "Jadwal shift Excel rawan bentrok: menyalin tabel mingguan berisiko tumpang tindih dan bertabrakan dengan cuti.",
        "Rekap cut-off melelahkan: berjam-jam menghitung ulang sisa cuti, lupa absen pulang, dan jam lembur secara manual.",
      ],
      afterBadge: "Dengan siHR · Terverifikasi & Tenang",
      afterItems: [
        "GPS geofence terverifikasi server: absen mobile < 3 detik dari ponsel iOS & Android tim Anda—tanpa beli perangkat baru.",
        "Perencana shift bebas bentrok: salin minggu lalu, pakai templat berulang, dukung shift lintas tengah malam (+1), dan cek konflik.",
        "Antrean terpadu + ekspor siap payroll: setujui pengajuan dalam hitungan detik dan ekspor rekap CSV/Excel rapi untuk input gaji.",
      ],
    },
    portals: {
      kicker: "Tiga Portal Khusus",
      title: "Satu platform, tiga tampilan rapi sesuai peran masing-masing.",
      items: [
        {
          id: "employee",
          tab: "Portal Karyawan (Mobile)",
          audience: "Untuk Karyawan & Atasan · iOS 14+ & Android 8+",
          headline: "Hari kerja Anda, jelas dalam satu ketukan.",
          subhead:
            "Absen masuk kurang dari 3 detik, cek jadwal shift terkini, dan ajukan cuti, lembur, atau koreksi absen dengan tenang dari ponsel Anda.",
          bullets: [
            "Tombol utama absen 168 px: absen di dalam radius otomatis disetujui dengan stempel waktu server otoritatif.",
            "Alur tenang di luar radius: kirim alasan tertulis berstatus Menunggu persetujuan tanpa diblokir.",
            "Jadwal kerja selalu terbaru: lihat jadwal shift, hari libur, libur nasional, dan penanda shift malam (+1).",
            "Cuti, lembur & koreksi transparan: cek saldo cuti, lampirkan dokumen pendukung opsional, batalkan pengajuan menunggu, atau ajukan koreksi lupa absen.",
          ],
          privacyNote:
            'Privasi eksplisit: "Lokasi hanya dibaca saat Anda menekan tombol." Masuk mudah dengan Kode perusahaan 4–12 karakter.',
          imageSrc: "/images/hero-mobile-showcase.png",
          imageAlt:
            "Tiga layar Aplikasi Mobile Karyawan siHR: Riwayat absensi, Absen masuk Hari Ini, dan Profil karyawan.",
          imageWidth: 1200,
          imageHeight: 900,
        },
        {
          id: "merchant",
          tab: "Portal Perusahaan HR (Web)",
          audience: "Untuk Admin Perusahaan, HR & Manajer",
          headline:
            "Satu pusat kendali yang tenang untuk karyawan, geofence, shift, dan persetujuan.",
          subhead:
            "Kelola semua cabang dari ruang kerja operasional yang terisolasi khusus untuk perusahaan Anda—lengkap dengan peta geofence Leaflet dan ekspor CSV/Excel.",
          bullets: [
            "Direktori karyawan CRUD, impor massal CSV/Excel, tautan undangan aktivasi, dan nonaktifkan akses saat resign.",
            "Lokasi kerja berbasis peta: atur titik koordinat dan radius (meter) tiap cabang; verifikasi pin lokasi absen di peta Leaflet.",
            "Matriks jadwal mingguan & bulanan: 8 pilihan warna shift, shift lintas tengah malam, salin minggu lalu, dan peringatan bentrok.",
            "Kotak Masuk Persetujuan terpadu untuk absen luar radius, koreksi, cuti, dan lembur—dengan ekspor CSV/Excel rapi untuk input payroll.",
          ],
          privacyNote:
            "Hak akses peran ketat dan log audit lengkap khusus di ruang kerja perusahaan Anda.",
          imageSrc: "/images/portal-merchant.svg",
          imageAlt:
            "Portal Perusahaan HR menampilkan peta radius geofence Leaflet Jakarta HQ, jadwal shift 7 hari dengan shift malam, dan Kotak Masuk Persetujuan.",
          imageWidth: 1200,
          imageHeight: 760,
        },
        {
          id: "admin",
          tab: "Admin SaaS HR (Platform)",
          audience: "Untuk Operator Platform & Grup Multi-Perusahaan",
          subhead:
            "Kelola tenant perusahaan, tetapkan paket dan batas karyawan, serta audit setiap aktivitas platform sambil menjaga ketat privasi data karyawan tiap tenant.",
          bullets: [
            "Tata kelola siklus tenant lintas status Trial, Aktif, Ditangguhkan, dan Dihentikan beserta batas maksimal karyawan.",
            "Penetapan paket manual, statistik jumlah karyawan/MAU agregat, dan siaran pengumuman pemeliharaan platform.",
            "Tanpa akses PII karyawan bawaan untuk peran Super Admin, Dukungan, dan Keuangan.",
            "Wajib 2FA serta impersonation dukungan berizin tenant dan berbatas waktu yang tercatat permanen di log audit.",
          ],
          privacyNote:
            "Operator platform hanya melihat angka agregat kecuali tenant memberikan izin impersonation berbatas waktu.",
          imageSrc: "/images/portal-admin.svg",
          imageAlt:
            "Konsol tata kelola Admin SaaS HR menampilkan batas karyawan tenant, log audit platform, dan tanpa akses bawaan ke data pribadi karyawan.",
          imageWidth: 1200,
          imageHeight: 760,
        },
      ],
    },
    features: {
      kicker: "Kapabilitas Produk & Peta Jalan",
      title: "Semua yang sudah dijalankan siHR—dan yang sedang kami bangun.",
      items: [
        {
          title: "Ruang Kerja Multi-Tenant & Kode Perusahaan",
          chip: "Tersedia",
          tone: "success",
          desc: "Pendaftaran mandiri dengan Kode Perusahaan 4–12 karakter, masa uji terpandu, dan isolasi tenant_id yang ketat di lapisan data.",
        },
        {
          title: "Peran, Undangan & Masuk Aman",
          chip: "Tersedia",
          tone: "success",
          desc: "Peran Admin Tenant, HR, Manajer, dan Karyawan, tautan undangan, reset kata sandi, refresh token berotasi, serta login terpisah untuk tiap portal.",
        },
        {
          title: "Data Karyawan & Data Induk",
          chip: "Tersedia",
          tone: "success",
          desc: "Profil, data kepegawaian, departemen, jabatan, lokasi kerja, garis pelaporan, dan penonaktifan akses saat karyawan keluar.",
        },
        {
          title: "Impor/Ekspor CSV & Dokumen",
          chip: "Tersedia",
          tone: "success",
          desc: "Onboarding satu cabang lewat impor CSV tervalidasi, ekspor daftar karyawan, serta lampirkan dokumen KTP atau kontrak pada tiap data.",
        },
        {
          title: "Geofence GPS di Sisi Server",
          chip: "Tersedia",
          tone: "success",
          desc: "Koordinat, akurasi GPS, dan waktu server divalidasi dengan jarak Haversine terhadap radius cabang. Absen dalam radius disetujui otomatis kurang dari 3 detik.",
        },
        {
          title: "Alur Luar Radius yang Tenang",
          chip: "Tersedia",
          tone: "success",
          desc: "Tim lapangan tidak pernah terkunci. Absen di luar radius tercatat dengan alasan wajib dan titik GPS, lalu diteruskan ke inbox persetujuan atasan dengan peta.",
        },
        {
          title: "Kontrol Anti-Kecurangan",
          chip: "Tersedia",
          tone: "success",
          desc: "Deteksi mock location, batas akurasi GPS rendah, dan penguncian satu perangkat per akun (opsional) menjaga integritas absensi.",
        },
        {
          title: "Koreksi Absensi",
          chip: "Tersedia",
          tone: "success",
          desc: "Lupa absen? Karyawan mengajukan koreksi yang melalui alur persetujuan yang sama dan meninggalkan jejak audit.",
        },
        {
          title: "Rekap Absensi, Peta & Ekspor",
          chip: "Tersedia",
          tone: "success",
          desc: "Daftar absensi harian dan bulanan dengan status terlambat, pulang cepat, dan absen, peta lokasi absen, serta ekspor CSV/Excel.",
        },
        {
          title: "Roster Shift Lintas Tengah Malam",
          chip: "Tersedia",
          tone: "success",
          desc: "Template shift dengan warna, jam istirahat, dan dukungan lintas tengah malam. Salin minggu lalu, tugaskan massal, pola berulang, tandai libur, dan cek tumpang tindih sebelum publikasi.",
        },
        {
          title: "Manajemen Cuti",
          chip: "Tersedia",
          tone: "success",
          desc: "Jenis cuti berbayar dan tidak berbayar, cuti setengah hari, lampiran, saldo yang berkurang dan kembali otomatis, persetujuan, serta kalender cuti tim.",
        },
        {
          title: "Pengajuan & Aturan Lembur",
          chip: "Tersedia",
          tone: "success",
          desc: "Karyawan mengajukan lembur, atasan menyetujui, dan aturan durasi minimum, batas harian/bulanan, serta pembulatan menjaga konsistensi. Ringkasan bulanan diekspor sebagai input penggajian.",
        },
        {
          title: "Aplikasi Mobile Karyawan",
          chip: "Tersedia",
          tone: "success",
          desc: "Aplikasi Android dan iOS untuk absen masuk/pulang, riwayat absensi, jadwal, cuti, lembur, dan profil swalayan terbatas.",
        },
        {
          title: "Jejak Audit",
          chip: "Tersedia",
          tone: "success",
          desc: "Persetujuan dan perubahan penting pada profil tercatat, sehingga setiap keputusan dapat ditelusuri ke siapa dan kapan.",
        },
        {
          title: "Portal Admin SaaS",
          chip: "Tersedia",
          tone: "success",
          desc: "Kelola tenant di status trial, aktif, ditangguhkan, dan dihentikan, tetapkan paket dan batas karyawan, kelola staf platform, dan tinjau log audit platform.",
        },
        {
          title: "Inbox Persetujuan Terpadu",
          chip: "Tersedia",
          tone: "success",
          desc: "Satu antrean untuk cuti, lembur, absensi luar radius, dan koreksi, sehingga penyetuju bekerja dari satu tempat.",
        },
        {
          title: "Notifikasi Push, Email & Dalam Aplikasi",
          chip: "Dalam pengembangan",
          tone: "warning",
          desc: "Pemberitahuan untuk pengajuan, persetujuan, dan publikasi roster lewat mobile, email, dan di dalam aplikasi.",
        },
        {
          title: "Absen Offline & Sinkronisasi",
          chip: "Dalam pengembangan",
          tone: "warning",
          desc: "Antrekan absen di ponsel saat tanpa sinyal dan sinkronkan nanti, ditandai jelas sebagai offline.",
        },
        {
          title: "Dasbor & Laporan",
          chip: "Tersedia",
          tone: "success",
          desc: "Jumlah karyawan, absensi hari ini, daftar terlambat, persetujuan tertunda, serta ringkasan cuti dan lembur, dengan ekspor CSV/Excel.",
        },
        {
          title: "Impersonasi Dukungan Berizin",
          chip: "Dalam pengembangan",
          tone: "warning",
          desc: "Dukungan platform hanya dapat masuk sebagai tenant dengan izin tenant, dalam waktu terbatas, dan setiap langkah dicatat.",
        },
        {
          title: "Penguatan Keamanan Platform",
          chip: "Dalam pengembangan",
          tone: "warning",
          desc: "2FA wajib, daftar IP yang diizinkan, dan sesi lebih ketat untuk staf platform.",
        },
        {
          title: "Pengumuman & Feature Flag",
          chip: "Dalam pengembangan",
          tone: "warning",
          desc: "Siarkan pemberitahuan pemeliharaan dan catatan rilis ke tenant, serta aktifkan atau matikan fitur per paket.",
        },
        {
          title: "Akrual Cuti & Persetujuan Tahap HR",
          chip: "Dalam pengembangan",
          tone: "warning",
          desc: "Akrual cuti berbasis aturan dan tahap persetujuan HR opsional setelah atasan langsung.",
        },
        {
          title: "Penagihan & Faktur",
          chip: "Dalam pengembangan",
          tone: "warning",
          desc: "Paket, faktur, pemakaian, dan konfirmasi pembayaran manual, diikuti pembayaran mandiri lewat payment gateway.",
        },
        {
          title: "Penggajian",
          chip: "Direncanakan",
          tone: "info",
          desc: "Perhitungan gaji, pajak penghasilan, dan jaminan sosial, dibangun di atas data absensi, cuti, dan lembur yang sudah ada di siHR.",
        },
        {
          title: "Tukar Shift & Penjadwalan Otomatis",
          chip: "Direncanakan",
          tone: "info",
          desc: "Karyawan bertukar shift dengan persetujuan, dan roster terisi sendiri dari aturan dan ketersediaan.",
        },
        {
          title: "Absensi Wajah, Wi-Fi & BLE",
          chip: "Direncanakan",
          tone: "info",
          desc: "Cara verifikasi kehadiran tambahan: pengenalan wajah, Wi-Fi, dan beacon Bluetooth di samping GPS.",
        },
        {
          title: "SSO, Peran Kustom & Domain Sendiri",
          chip: "Direncanakan",
          tone: "info",
          desc: "Single sign-on per perusahaan, peran yang Anda tentukan sendiri, dan domain sendiri untuk portal.",
        },
        {
          title: "Alur Persetujuan Multi-Level Kustom",
          chip: "Direncanakan",
          tone: "info",
          desc: "Susun rantai persetujuan dengan jumlah tingkat dan kondisi sesuai kebutuhan perusahaan Anda.",
        },
        {
          title: "Analitik Lanjutan & Bagan Organisasi",
          chip: "Direncanakan",
          tone: "info",
          desc: "Tren absensi, cuti, dan lembur, serta bagan organisasi interaktif.",
        },
        {
          title: "Integrasi HRIS & Akuntansi",
          chip: "Direncanakan",
          tone: "info",
          desc: "Konektor bawaan ke sistem HR dan akuntansi lain, sehingga data mengalir tanpa ekspor.",
        },
      ],
      diagramCaption:
        "Alur satu ketukan absen dari verifikasi GPS mobile hingga ekspor CSV/Excel bulanan siap input payroll.",
      diagramAlt:
        "Diagram verifikasi absen siHR: GPS saat tombol ditekan, cek Haversine di server, status disetujui atau menunggu alasan, hingga ekspor CSV/Excel siap input payroll.",
    },
    roi: {
      kicker: "Kalkulator Hemat Waktu & Biaya (2 Menit)",
      title: "Berapa jam kerja tim HR yang habis untuk rekap Excel & chat WhatsApp tiap bulan?",
      body: "Masukkan jumlah karyawan, jumlah cabang, dan jam rekap mingguan Anda untuk melihat estimasi waktu kerja HR serta penghematan mesin absensi—dalam IDR atau USD.",
      cta: "Buka Kalkulator ROI siHR",
      secondaryCta: "Lihat Ringkasan Produk",
    },
    pricing: {
      kicker: "Paket Transparan",
      title: "Mulai dengan Pilot Terpandu 14 Hari di 1–2 cabang.",
      subhead:
        "Seluruh paket diaktifkan secara terpandu melalui Admin SaaS HR—tanpa biaya mesin absensi atau jebakan tagihan otomatis.",
      footnote:
        "*Harga di atas merupakan skema paket peluncuran saat ini. Penetapan paket dan batas jumlah karyawan dilakukan secara langsung saat aktivasi pilot terpandu (gerbang pembayaran mandiri ada di peta jalan kami).",
      currencyLabel: "Mata Uang",
      tierCta: "Mulai Pilot 14 Hari",
      tiers: [
        {
          name: "Starter",
          target: "Hingga 25 karyawan · 1–2 lokasi kerja",
          priceIdr: "Rp 350.000 / bln",
          priceIdrAlt: "flat, atau Rp 15.000 / karyawan / bln",
          priceUsd: "$25 / bln",
          priceUsdAlt: "flat",
          recommended: false,
          features: [
            "Absen GPS geofence (iOS & Android)",
            "Master shift & jadwal dasar",
            "Alur persetujuan cuti & lembur",
            "Aplikasi Mobile + Portal Perusahaan HR",
          ],
        },
        {
          name: "Growth",
          target: "26–250 karyawan · Multi-cabang",
          priceIdr: "Rp 12.500",
          priceIdrAlt: "/ karyawan / bulan",
          priceUsd: "$1.25",
          priceUsdAlt: "/ pengguna / bulan",
          recommended: true,
          badge: "Direkomendasikan",
          features: [
            "Semua fitur Starter + geofence multi-cabang",
            "Templat shift berulang & salin minggu lalu",
            "Deteksi mock-location & kunci 1 perangkat",
            "Impor massal & ekspor CSV/Excel siap input payroll",
          ],
        },
        {
          name: "Enterprise / Multi-Tenant",
          target: "250+ karyawan atau grup multi-perusahaan",
          priceIdr: "Mulai Rp 3.500.000 / bln",
          priceIdrAlt: "Penyesuaian volume khusus",
          priceUsd: "$250+ / bln",
          priceUsdAlt: "Penyesuaian volume khusus",
          recommended: false,
          features: [
            "Pendampingan onboarding < 1 hari khusus",
            "Batas karyawan khusus & setup multi-entitas",
            "Dukungan prioritas jam kerja WIB",
            "Bantuan teknis teraudit berbasis izin",
          ],
        },
      ],
    },
    privacyBanner: {
      title: "Dirancang untuk Kepercayaan Karyawan—Bukan Pelacakan 24 Jam.",
      body: "siHR hanya mengambil koordinat GPS tepat saat karyawan menekan tombol Absen masuk atau Absen pulang. Tidak ada pelacakan lokasi di latar belakang, tidak ada SDK iklan, dan seluruh data terisolasi ketat berdasarkan tenant_id. Admin platform pun tidak memiliki akses bawaan ke data pribadi karyawan.",
      cta: "Baca Kebijakan Privasi Lengkap",
      highlights: [
        "GPS latar depan hanya saat ketuk absen",
        "Tanpa pelacakan 24/7 atau SDK iklan",
        "Isolasi tenant_id per perusahaan",
        "Penghapusan lewat HR & selaras UU PDP",
      ],
    },
    faq: {
      kicker: "Pertanyaan yang Sering Diajukan",
      items: [
        {
          q: "Apakah siHR melacak lokasi GPS karyawan terus-menerus di luar jam kerja?",
          a: "Tidak. Izin lokasi (hanya di latar depan / foreground) aktif tepat saat karyawan menekan tombol Absen masuk atau Absen pulang dengan pemberitahuan persetujuan yang jelas. siHR tidak pernah meminta atau menjalankan pelacakan lokasi di latar belakang.",
        },
        {
          q: "Apakah siHR menghitung gaji bulanan, PPh 21, atau BPJS?",
          a: "Belum—penggajian ada di peta jalan kami. Saat ini siHR berfokus penuh pada akurasi absensi, jadwal shift, saldo cuti, dan aturan lembur. Hasilnya diekspor dalam format CSV/Excel yang rapi sebagai input siap pakai untuk proses penggajian atau akuntan Anda.",
        },
        {
          q: "Apakah perusahaan harus membeli mesin sidik jari atau pakai face recognition?",
          a: "Tidak perlu. Pengenalan wajah dan integrasi mesin biometrik ada di peta jalan kami, tetapi belum Anda butuhkan sekarang. Karyawan absen dari ponsel Android 8+ atau iOS 14+ yang sudah dimiliki, sementara integritas data dijaga lewat geofence Haversine di server, deteksi mock location, batas akurasi GPS, dan penguncian 1 perangkat opsional.",
        },
        {
          q: "Bagaimana jika tim lapangan atau teknisi absen di luar radius kantor?",
          a: "Mereka tidak akan diblokir. Absen di luar radius tetap tercatat dengan status Menunggu persetujuan, disertai alasan tertulis singkat. Manajer dapat meninjau lalu menyetujui atau menolaknya dari kotak masuk persetujuan lengkap dengan pin peta.",
        },
        {
          q: "Bagaimana data karyawan perusahaan kami dipisahkan dari perusahaan lain?",
          a: "Setiap baris data memiliki tenant_id yang ditegakkan di lapisan basis data, dan token autentikasi menetapkan identitas perusahaan langsung dari server. Operator platform tidak memiliki akses bawaan ke data pribadi karyawan; bantuan teknis via impersonation wajib persetujuan tenant, berbatas waktu, dan tercatat di log audit.",
        },
        {
          q: "Seberapa cepat kami bisa mulai pakai, dan bagaimana karyawan login?",
          a: "Sebagian besar perusahaan siap melakukan absen pertama kurang dari 1 hari: cukup impor karyawan lewat CSV/Excel, tentukan titik lokasi kerja, atur jadwal shift, dan kirim tautan undangan. Karyawan masuk sekali menggunakan Kode perusahaan (4–12 karakter), email kerja, dan kata sandi.",
        },
      ],
    },
    pilot: {
      kicker: "Onboarding Terpandu",
      title: "Siap Aktif di Semua Cabang dalam Kurang dari 1 Hari?",
      subhead:
        "Ajukan Pilot Terpandu 14 Hari. Bagikan jumlah cabang dan anggota tim Anda—kami bantu menyiapkan Kode perusahaan, geofence lokasi kerja, dan impor awal CSV.",
      steps: [
        "1. Kirim daftar cabang & data karyawan CSV",
        "2. Terima Kode perusahaan & akses Portal HR",
        "3. Absen mobile terverifikasi pertama < 1 hari",
      ],
      contactLine: `${siteConfig.contactEmail} · Sen–Jum 09:00–18:00 WIB (UTC+07:00)`,
      fields: {
        name: "Nama Lengkap",
        namePlaceholder: "cth. Budi Santoso",
        company: "Nama Perusahaan",
        companyPlaceholder: "cth. PT Acme Nusantara",
        email: "Email Kerja",
        emailPlaceholder: "budi@perusahaan.co.id",
        whatsapp: "Nomor WhatsApp (opsional)",
        whatsappPlaceholder: "+62 812-xxxx-xxxx",
        teamSize: "Jumlah Karyawan",
        branches: "Jumlah Lokasi Kerja / Cabang",
        notes: "Proses absen saat ini (opsional)",
        notesPlaceholder: "cth. Pindah dari Excel & WhatsApp di 4 cabang",
      },
      teamSizeOptions: ["1–25 karyawan", "26–100 karyawan", "101–250 karyawan", "250+ karyawan"],
      branchOptions: ["1–2 cabang", "3–5 cabang", "6–15 cabang", "16+ cabang"],
      submit: "Ajukan Pilot Terpandu 14 Hari",
      consent:
        "Dengan mengirim formulir ini, Anda setuju kami menghubungi Anda terkait pilot siHR sesuai",
      privacyLinkLabel: "Kebijakan Privasi",
      successTitle: "Ringkasan pilot siap dikirim",
      successBody: `Kirim ringkasan pilot yang sudah terisi ke ${siteConfig.contactEmail} atau salin detail di bawah—tim onboarding kami membalas dalam 1 hari kerja (WIB).`,
      openEmailCta: `Kirim Email ke ${siteConfig.contactEmail}`,
      copySummaryCta: "Salin Ringkasan Pilot",
      copiedToast: "Ringkasan pilot disalin.",
    },
    footer: {
      summary:
        "Operasional tenaga kerja terverifikasi lokasi yang tenang untuk tim multi-cabang. Tersedia di Android, iOS, dan Web.",
      productHeading: "Platform",
      resourcesHeading: "Alat & Materi",
      legalHeading: "Privasi & Kepercayaan",
      onePager: "Ringkasan Produk",
      roiCalculator: "Kalkulator ROI",
      privacyPolicy: "Kebijakan Privasi",
      playStoreLabel: "Unduh siHR di Google Play",
      playStorePending: "Aplikasi Karyawan Android 8+ & iOS 14+",
      supportHours: "Sen–Jum 09:00–18:00 WIB (UTC+07:00)",
      copyright: "© 2026 siHR. Operasional Tenaga Kerja, Terverifikasi.",
    },
  },
};

export const privacyCopy: Record<Locale, PrivacyLocaleCopy> = {
  en: {
    seo: {
      title: "Privacy Policy — siHR",
      description:
        "How siHR collects, isolates, stores, and protects personal data across the Employee Mobile App (iOS & Android), HR Merchant Portal, HR SaaS Admin, and website.",
    },
    eyebrow: "Legal & Google Play Data Safety Alignment",
    title: "Privacy Policy — siHR",
    subtitle:
      "Applies to the siHR Employee Mobile App (iOS & Android), HR Merchant Portal, HR SaaS Admin Portal, and siHR marketing website.",
    effectiveLabel: "Effective Date",
    effectiveDate: siteConfig.effectiveDateEn,
    updatedLabel: "Last Updated",
    updatedDate: siteConfig.effectiveDateEn,
    tocTitle: "On this page",
    backToHome: "Back to siHR Home",
    quickSummaryTitle: "Plain-Language Privacy Commitment",
    quickSummaryItems: [
      "Foreground location only: GPS is read strictly when an employee taps Clock in or Clock out — never in the background.",
      "Zero ad trackers: No advertising IDs, no third-party ad SDKs, and no crash/analytics SDKs wired in the mobile app.",
      "Strict tenant_id isolation: Each company's workspace is isolated at the database layer; platform staff have zero default PII access.",
      "Employer-managed deletion: Accounts are provisioned by your employer (Data Controller). Deletion, correction, and access requests go through your HR / Tenant Admin or our privacy contact.",
    ],
    dataTableSectionId: "data-collected",
    dataTableHeaders: {
      category: "Category",
      data: "Specific Data",
      purpose: "When & Why Collected",
      optional: "Optional?",
    },
    dataTableRows: [
      {
        category: "Precise Location (Foreground Only)",
        data: "Latitude, longitude, GPS accuracy, server-calculated geofence distance (ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION)",
        purpose:
          "Captured strictly when you tap Clock in or Clock out (after an explicit location notice) to verify Haversine geofence range on the server and detect mock locations. Never collected in the background.",
        optional: "Required to clock in/out via app",
      },
      {
        category: "Account & Employee Profile",
        data: "Employee ID, full name, work email, phone number, address, profile photo, gender, date of birth, department, position, work location, manager, join date, employment type",
        purpose:
          "Provisioned by your employer's HR or updated via self-service (phone, address, profile photo) for authentication, roster scheduling, and HR administration.",
        optional: "Phone, address & profile photo optional",
      },
      {
        category: "Emergency Contact",
        data: "Emergency contact name and phone number",
        purpose: "Displayed from your employer's HR records for workplace safety reference.",
        optional: "Managed by employer",
      },
      {
        category: "App Activity & Workforce Records",
        data: "Authoritative server timestamps, offline flag, attendance status (Approved, Pending approval, Rejected), out-of-range written reasons, correction requests, shift rosters, leave & overtime requests and approval notes",
        purpose:
          "Generated when using attendance, shift scheduling, leave, and overtime workflows.",
        optional: "Required for core app functionality",
      },
      {
        category: "Photos, Documents & Leave Attachments",
        data: "Profile photo (JPEG/PNG), supporting leave attachments, and HR-managed employee documents (e.g., ID card, contract)",
        purpose:
          "Collected only when you upload a profile photo, attach a supporting file to a leave request, or when HR uploads employee records.",
        optional: "Yes (optional unless required by tenant leave policy)",
      },
      {
        category: "Device & Security Identifiers",
        data: "Random per-install UUID device ID; encrypted/Keystore/Keychain auth tokens (Android allowBackup disabled); user-agent & IP in refresh/audit logs",
        purpose:
          "Generated on install for session security, rate limiting, auditability, and optional 1-device-per-account anti-fraud binding.",
        optional: "Required for app security",
      },
      {
        category: "Website Pilot Inquiries",
        data: "Name, company name, work email, optional WhatsApp number, team size, branch count",
        purpose:
          "Voluntarily provided via our pilot inquiry brief or email to schedule a 14-day guided pilot.",
        optional: "Yes (website visitors only)",
      },
    ],
    sections: [
      {
        id: "roles",
        title: "1. Multi-Tenant Roles: Employer (Data Controller) vs. siHR (Data Processor)",
        paragraphs: [
          "siHR is a multi-tenant B2B workforce operations platform.",
          "For Workplace & Employee Data: Your employer or organization (the Tenant) is the Data Controller. Your employer determines who is onboarded, sets work location geofences and attendance policies, and manages shift, leave, and overtime approvals. siHR acts as the Data Processor, processing workplace records strictly on your employer's behalf and isolated by tenant_id.",
          `For Website & Pilot Inquiries: When you contact us or request a guided pilot via ${siteConfig.contactEmail}, siHR acts as the Data Controller for that business inquiry.`,
        ],
      },
      {
        id: "data-collected",
        title: "2. Data We Collect & How It Is Used",
        paragraphs: [
          "We collect only the minimum data needed to deliver location-verified attendance, shift scheduling, leave/overtime approvals, and account security. Every category below aligns with our Google Play Data safety declaration.",
        ],
      },
      {
        id: "not-collected",
        title: "3. Data We Do NOT Collect",
        paragraphs: [
          "In accordance with our Android manifest, iOS Info.plist, and current codebase, the siHR mobile app does not collect or access:",
        ],
        bullets: [
          "Continuous or background location (ACCESS_BACKGROUND_LOCATION is never requested or declared).",
          "Financial data, bank account details, or payment card numbers.",
          "Health records or biometric / face-recognition templates.",
          "Device contacts, SMS/call logs, personal calendar, or web browsing history.",
          "Advertising ID (AD_ID) or third-party behavioral advertising SDKs.",
          "Automated crash-reporting or analytics SDKs (not wired in the current release; this policy will be updated prior to enabling any diagnostic SDK).",
        ],
      },
      {
        id: "sharing",
        title: "4. How Data Is Shared & Who Can See It",
        paragraphs: [
          "We never sell personal data or share it with advertisers. Access is bounded strictly by role and tenant:",
        ],
        bullets: [
          "Your Employer (Tenant Admin, HR & Assigned Managers): Profile, attendance records, clock-in map coordinates, leave, overtime, and correction logs are visible only to authorized users within your tenant_id. Managers view records for their assigned team.",
          "siHR Platform Staff (Zero Default Access & Audited Impersonation): Super Admin, Support, and Finance roles have zero default access to employee personal or location data—they view aggregate tenant metrics and plan limits only. Any technical support troubleshooting inside a tenant workspace requires explicit tenant consent, is time-limited, and is logged in the platform audit trail.",
          "Essential Infrastructure Providers: Data is processed on encrypted servers, relational database/object storage, and push notification gateways (Firebase Cloud Messaging / Apple Push Notification service) strictly to operate the service.",
        ],
      },
      {
        id: "security",
        title: "5. Security Safeguards",
        paragraphs: [
          "We protect workplace and account data using defense-in-depth engineering controls:",
        ],
        bullets: [
          "Encryption in transit via HTTPS/TLS and storage encryption at rest.",
          "Strict tenant_id isolation enforced at the data layer; API endpoints resolve tenant identity exclusively from server-issued JWT claims, never client parameters.",
          'Authentication tokens and per-install device IDs are stored in Android Keystore / iOS Keychain (FlutterSecureStorage), with Android cloud backup (android:allowBackup="false") explicitly disabled.',
          "Login and password-reset responses prevent tenant/email enumeration, and platform admin accounts enforce mandatory 2FA.",
        ],
      },
      {
        id: "retention-deletion",
        title: "6. Data Retention & Deletion Requests",
        paragraphs: [
          "Retention During Active Employment: Workplace records are retained while your employer maintains an active tenant workspace or as needed to comply with applicable labor, tax, and recordkeeping laws (including Indonesian Law No. 27 of 2022 on Personal Data Protection / UU PDP).",
          "Tenant Termination Lifecycle: Tenants move through Trial → Active → Suspended → Terminated states. Upon termination, all tenant logins and API access are blocked immediately, and employers may request full deletion after completing any required data export.",
          "Important Note on Account & Data Deletion: siHR is an employer-provisioned B2B platform and does not currently expose an automated self-service deletion button inside the mobile app.",
        ],
        bullets: [
          "For Employees (Primary Path): Submit account deactivation, correction, or data erasure requests directly to your Employer's HR Department or Tenant Admin. HR can deactivate login access and remove/soft-delete employee records immediately, and escalate full erasure requests to siHR.",
          `Direct Escalation & Website Inquiries: If your employer is unreachable or you submitted a pilot inquiry on our website, email ${siteConfig.contactEmail} with your full name, Company code (if applicable), and work email. We acknowledge verified requests within 3 business days and coordinate completion within 14–30 days in accordance with UU PDP and GDPR principles.`,
        ],
      },
      {
        id: "children",
        title: "7. Minimum Age (18+)",
        paragraphs: [
          "siHR is a workplace productivity application intended strictly for employed adults aged 18 and older. It is not directed at children under 18.",
        ],
      },
      {
        id: "changes-contact",
        title: "8. Changes to This Policy & Contact",
        paragraphs: [
          "We may update this Privacy Policy before introducing new capabilities such as optional crash diagnostics or upcoming modules. The latest version is always published at /privacy-policy with its updated effective date.",
        ],
      },
    ],
    contactCard: {
      title: "Privacy & Data Protection Contact",
      body: "For privacy inquiries, tenant data export/erasure escalations, or Google Play Data safety verification:",
      emailLabel: "Email",
      hoursLabel: "Support Hours",
      hoursValue: "Monday–Friday, 09:00–18:00 WIB (UTC+07:00), Jakarta, Indonesia",
    },
  },
  id: {
    seo: {
      title: "Kebijakan Privasi — siHR",
      description:
        "Penjelasan lengkap tentang bagaimana siHR mengumpulkan, mengisolasi, menyimpan, dan melindungi data pribadi di Aplikasi Mobile Karyawan, Portal Perusahaan HR, dan Admin SaaS HR.",
    },
    eyebrow: "Legal & Keselarasan Keamanan Data Google Play",
    title: "Kebijakan Privasi — siHR",
    subtitle:
      "Berlaku untuk Aplikasi Mobile Karyawan siHR (iOS & Android), Portal Perusahaan HR, Admin SaaS HR, serta situs pemasaran siHR.",
    effectiveLabel: "Tanggal Berlaku",
    effectiveDate: siteConfig.effectiveDateId,
    updatedLabel: "Terakhir Diperbarui",
    updatedDate: siteConfig.effectiveDateId,
    tocTitle: "Daftar isi",
    backToHome: "Kembali ke Beranda siHR",
    quickSummaryTitle: "Ringkasan Komitmen Privasi",
    quickSummaryItems: [
      "Lokasi hanya di latar depan (foreground): GPS dibaca tepat saat karyawan menekan Absen masuk atau Absen pulang — tidak pernah di latar belakang.",
      "Tanpa pelacak iklan: Tidak ada ID iklan (AD_ID), tidak ada SDK iklan, dan belum ada SDK crash/telemetri otomatis di aplikasi mobile.",
      "Isolasi tenant_id ketat: Data tiap perusahaan terpisah di lapisan basis data; staf platform tidak memiliki akses bawaan ke data pribadi karyawan.",
      "Penghapusan melalui perusahaan: Akun disediakan oleh pemberi kerja (Pengendali Data). Permintaan koreksi atau penghapusan diajukan ke HR / Admin Perusahaan atau kontak privasi kami.",
    ],
    dataTableSectionId: "data-collected",
    dataTableHeaders: {
      category: "Kategori",
      data: "Data Spesifik",
      purpose: "Kapan & Mengapa Dikumpulkan",
      optional: "Opsional?",
    },
    dataTableRows: [
      {
        category: "Lokasi Presisi (Hanya Latar Depan)",
        data: "Lintang, bujur, akurasi GPS, jarak geofence hasil hitung server (ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION)",
        purpose:
          "Diambil tepat saat Anda menekan tombol Absen masuk atau Absen pulang (setelah pemberitahuan izin lokasi) untuk memverifikasi jarak Haversine di server dan mendeteksi mock location. Tidak pernah dikumpulkan di latar belakang.",
        optional: "Wajib untuk absen via aplikasi",
      },
      {
        category: "Akun & Profil Karyawan",
        data: "ID karyawan, nama lengkap, email kerja, nomor telepon, alamat, foto profil, jenis kelamin, tanggal lahir, departemen, jabatan, lokasi kerja, manajer, tanggal bergabung, status kerja",
        purpose:
          "Dibuat/diimpor oleh tim HR perusahaan Anda atau diperbarui secara mandiri (telepon, alamat, foto profil) untuk autentikasi, penjadwalan shift, dan administrasi HR.",
        optional: "Telepon, alamat & foto profil opsional",
      },
      {
        category: "Kontak Darurat",
        data: "Nama dan nomor telepon kontak darurat",
        purpose: "Ditampilkan dari catatan HR perusahaan Anda sebagai referensi keselamatan kerja.",
        optional: "Dikelola oleh perusahaan",
      },
      {
        category: "Aktivitas Aplikasi & Riwayat Kerja",
        data: "Stempel waktu server otoritatif, penanda offline, status kehadiran (Disetujui, Menunggu persetujuan, Ditolak), alasan tertulis absen luar radius, pengajuan koreksi, jadwal shift, pengajuan cuti & lembur beserta catatan persetujuan",
        purpose: "Terbentuk saat Anda menggunakan fitur absensi, jadwal shift, cuti, dan lembur.",
        optional: "Wajib untuk fungsi utama aplikasi",
      },
      {
        category: "Foto, Dokumen & Lampiran Cuti",
        data: "Foto profil (JPEG/PNG), lampiran pendukung pengajuan cuti, serta dokumen karyawan yang dikelola HR (mis. KTP, kontrak)",
        purpose:
          "Dikumpulkan hanya saat Anda mengunggah foto profil, melampirkan dokumen pendukung cuti, atau saat HR mengunggah arsip karyawan.",
        optional: "Ya (opsional, kecuali diwajibkan kebijakan cuti perusahaan)",
      },
      {
        category: "Pengenal Perangkat & Keamanan",
        data: "ID perangkat UUID acak per instalasi; token autentikasi di penyimpanan aman Keystore/Keychain (allowBackup Android dinonaktifkan); user-agent & IP pada log sesi/audit",
        purpose:
          "Dibuat saat instalasi untuk keamanan sesi, pembatasan percobaan login, jejak audit, dan penguncian opsional 1 perangkat per akun.",
        optional: "Wajib untuk keamanan aplikasi",
      },
      {
        category: "Data Permintaan Pilot Situs Web",
        data: "Nama, nama perusahaan, email kerja, nomor WhatsApp opsional, jumlah karyawan, jumlah cabang",
        purpose:
          "Dikirim secara sukarela melalui formulir ringkasan pilot atau email untuk menjadwalkan pilot terpandu 14 hari.",
        optional: "Ya (khusus pengunjung situs web)",
      },
    ],
    sections: [
      {
        id: "roles",
        title: "1. Peran Multi-Tenant: Pemberi Kerja (Pengendali Data) vs. siHR (Prosesor Data)",
        paragraphs: [
          "siHR adalah platform SaaS operasional tenaga kerja B2B multi-tenant.",
          "Untuk Data Kerja & Karyawan: Perusahaan atau pemberi kerja Anda (Tenant) bertindak sebagai Pengendali Data (Data Controller). Perusahaan Anda menentukan karyawan yang didaftarkan, mengatur lokasi kerja dan geofence, serta mengelola persetujuan shift, cuti, dan lembur. siHR bertindak sebagai Prosesor Data (Data Processor) yang memproses data kerja semata-mata atas nama perusahaan Anda dengan isolasi tenant_id.",
          `Untuk Permintaan Pilot Situs Web: Saat Anda menghubungi kami atau mengajukan pilot terpandu melalui ${siteConfig.contactEmail}, siHR bertindak sebagai Pengendali Data atas data prospek tersebut.`,
        ],
      },
      {
        id: "data-collected",
        title: "2. Data yang Kami Kumpulkan & Tujuan Penggunaannya",
        paragraphs: [
          "Kami hanya mengumpulkan data minimum yang dibutuhkan untuk menghadirkan absensi terverifikasi lokasi, jadwal shift, persetujuan cuti/lembur, dan keamanan akun. Seluruh rincian di bawah ini selaras dengan deklarasi Keamanan Data Google Play.",
        ],
      },
      {
        id: "not-collected",
        title: "3. Data yang TIDAK Kami Kumpulkan",
        paragraphs: [
          "Sesuai manifes Android, Info.plist iOS, dan kode kami saat ini, aplikasi mobile siHR tidak mengumpulkan atau mengakses:",
        ],
        bullets: [
          "Lokasi terus-menerus atau di latar belakang (ACCESS_BACKGROUND_LOCATION tidak pernah diminta maupun dideklarasikan).",
          "Informasi keuangan, rekening bank, atau nomor kartu pembayaran.",
          "Data kesehatan maupun templat biometrik / pengenalan wajah.",
          "Daftar kontak, SMS/riwayat panggilan, kalender pribadi, atau riwayat penjelajahan web.",
          "ID Iklan (AD_ID) atau SDK pelacak iklan pihak ketiga.",
          "SDK pelaporan kerusakan (crash logs) atau analitik otomatis (belum diaktifkan di rilis saat ini; kebijakan ini akan diperbarui sebelum SDK diagnostik apa pun ditambahkan).",
        ],
      },
      {
        id: "sharing",
        title: "4. Pembagian Data & Pihak yang Dapat Mengakses",
        paragraphs: [
          "Kami tidak pernah menjual data pribadi atau membagikannya kepada pengiklan. Akses dibatasi ketat berdasarkan peran dan tenant:",
        ],
        bullets: [
          "Perusahaan Anda (Admin Perusahaan, HR & Manajer Terkait): Profil, riwayat absen, titik koordinat absen, cuti, lembur, dan koreksi hanya dapat dilihat oleh pengguna berwenang dalam tenant_id yang sama. Manajer hanya melihat data timnya.",
          "Staf Platform siHR (Tanpa Akses Bawaan & Impersonation Teraudit): Operator platform (Super Admin, Dukungan, Keuangan) tidak memiliki akses bawaan ke data pribadi atau lokasi karyawan—mereka hanya melihat angka agregat dan batas paket. Bantuan teknis di dalam ruang kerja perusahaan wajib memperoleh persetujuan eksplisit tenant, berbatas waktu, dan tercatat permanen di log audit platform.",
          "Penyedia Infrastruktur Inti: Data diproses melalui server terenkripsi, penyimpanan basis data/objek, serta layanan notifikasi push (Firebase Cloud Messaging / Apple Push Notification service) semata-mata untuk menjalankan layanan.",
        ],
      },
      {
        id: "security",
        title: "5. Perlindungan Keamanan",
        paragraphs: ["Kami melindungi data kerja dan akun dengan kontrol keamanan berlapis:"],
        bullets: [
          "Enkripsi lalu lintas data menggunakan HTTPS/TLS serta enkripsi data tersimpan (at rest).",
          "Isolasi tenant_id ketat di lapisan basis data; seluruh API membaca identitas perusahaan secara eksklusif dari klaim JWT sisi server, bukan parameter klien.",
          'Token autentikasi dan ID perangkat acak disimpan di Android Keystore / iOS Keychain (FlutterSecureStorage), dengan pencadangan cloud Android (android:allowBackup="false") dinonaktifkan.',
          "Respons gagal masuk dan lupa kata sandi mencegah enumerasi tenant/email, serta akun admin platform mewajibkan autentikasi 2FA.",
        ],
      },
      {
        id: "retention-deletion",
        title: "6. Retensi Data & Permintaan Penghapusan",
        paragraphs: [
          "Retensi Selama Masa Aktif: Data kerja disimpan selama perusahaan Anda mempertahankan ruang kerja tenant aktif atau sesuai kebutuhan kepatuhan hukum ketenagakerjaan dan pelindungan data yang berlaku (termasuk UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi / UU PDP).",
          "Siklus Hidup Tenant: Status tenant bergerak dari Trial → Aktif → Ditangguhkan → Dihentikan. Saat dihentikan, seluruh login dan akses API langsung diblokir, dan perusahaan dapat meminta penghapusan penuh setelah menyelesaikan ekspor data yang diperlukan.",
          "Catatan Penting Penghapusan Akun & Data: siHR adalah platform B2B yang disediakan oleh pemberi kerja dan saat ini belum menyediakan tombol penghapusan akun mandiri otomatis di dalam aplikasi mobile.",
        ],
        bullets: [
          "Untuk Karyawan (Jalur Utama): Ajukan permintaan penonaktifan akun, koreksi data, atau penghapusan data langsung ke Departemen HR atau Admin Perusahaan Anda. HR dapat langsung menonaktifkan akses login serta menghapus/soft-delete data karyawan, dan meneruskan permintaan penghapusan penuh ke siHR.",
          `Eskalasi Langsung & Prospek Situs Web: Jika perusahaan Anda tidak dapat dihubungi atau Anda mengirim permintaan pilot melalui situs web kami, kirim email ke ${siteConfig.contactEmail} dengan nama lengkap, Kode perusahaan (jika ada), dan email kerja Anda. Kami menanggapi permintaan terverifikasi dalam 3 hari kerja dan mengoordinasikan penyelesaiannya dalam 14–30 hari sesuai prinsip UU PDP dan GDPR.`,
        ],
      },
      {
        id: "children",
        title: "7. Batasan Usia (18+)",
        paragraphs: [
          "siHR adalah aplikasi produktivitas tempat kerja yang ditujukan khusus bagi pekerja dewasa berusia 18 tahun ke atas dan tidak ditujukan bagi anak-anak di bawah usia 18 tahun.",
        ],
      },
      {
        id: "changes-contact",
        title: "8. Perubahan Kebijakan & Kontak",
        paragraphs: [
          "Kami dapat memperbarui Kebijakan Privasi ini sebelum merilis kemampuan baru seperti diagnostik crash opsional atau modul mendatang. Versi terbaru selalu tersedia di /privacy-policy dengan tanggal berlaku yang diperbarui.",
        ],
      },
    ],
    contactCard: {
      title: "Kontak Privasi & Pelindungan Data",
      body: "Untuk pertanyaan privasi, eskalasi ekspor/penghapusan data tenant, atau verifikasi Keamanan Data Google Play:",
      emailLabel: "Email",
      hoursLabel: "Jam Layanan",
      hoursValue: "Senin–Jumat, 09:00–18:00 WIB (UTC+07:00), Jakarta, Indonesia",
    },
  },
};

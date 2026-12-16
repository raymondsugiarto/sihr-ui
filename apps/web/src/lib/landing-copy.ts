import type { Locale } from "@hr/core/locale";
import type { BillingCycle, PaidPlanId, PlanId } from "./pricing";
import { siteConfig } from "./site-config";

export type FeatureTone = "success" | "warning" | "info" | "neutral";

export interface PortalShowcaseItem {
  /** Picks the visual: employee app mockup, HR portal screenshot, or manager view mockup. */
  id: "employee" | "merchant" | "manager";
  tab: string;
  audience: string;
  headline?: string;
  subhead: string;
  bullets: string[];
  privacyNote: string;
  /** Accessible description of the visual. */
  imageAlt: string;
  /** Only for raster/SVG visuals (the HR portal screenshot). */
  image?: { src: string; width: number; height: number };
}

export interface FeatureItem {
  title: string;
  chip: string;
  tone: FeatureTone;
  desc: string;
}

export interface UseCaseItem {
  industry: string;
  scenario: string;
  points: string[];
}

/** One plan box outside the paid grid (Free/Gratis, Enterprise). */
export interface PlanBandCopy {
  name: string;
  /** Template: `{count}` = employee limit. */
  meta: string;
  description: string;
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
  useCases: {
    kicker: string;
    title: string;
    subhead: string;
    items: UseCaseItem[];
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
    diagramSrc: string;
    diagramCaption: string;
    diagramAlt: string;
  };
  roi: {
    kicker: string;
    title: string;
    body: string;
    cta: string;
    secondaryCta: string;
    newTabHint: string;
  };
  pricing: {
    kicker: string;
    title: string;
    subhead: string;
    cycleLabel: string;
    cycles: Record<BillingCycle, string>;
    cycleHint: Record<BillingCycle, string>;
    perEmployeeUnit: string;
    /** Template: `{total}`, `{count}`. */
    totalLine: string;
    /** Template: `{amount}`. */
    billedYearly: string;
    billedMonthly: string;
    /** Template: `{amount}`. */
    savingsBadge: string;
    popular: string;
    /** Label of every pricing button (all lead to the pilot form). */
    cta: string;
    /** Template: `{plan}`; accessible name of a pricing button. */
    ctaAriaLabel: string;
    /** Template: `{price}`. */
    overageLine: string;
    /** Template: `{max}`, `{price}`. */
    overageCapLine: string;
    planDescriptions: Record<PaidPlanId, string>;
    paidFeatures: string[];
    free: PlanBandCopy;
    enterprise: PlanBandCopy;
    /** Template: `{price}`. */
    overageNote: string;
    paymentNote: string;
  };
  privacyBanner: {
    eyebrow: string;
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
      plan: string;
      notes: string;
      notesPlaceholder: string;
    };
    teamSizeOptions: string[];
    branchOptions: string[];
    /** "unsure" is the default when nobody picked a plan from the pricing section. */
    planOptions: Record<PlanId | "unsure", string>;
    errors: { name: string; company: string; email: string };
    submit: string;
    consent: string;
    privacyLinkLabel: string;
    successTitle: string;
    successBody: string;
    openEmailCta: string;
    copySummaryCta: string;
    copiedToast: string;
    clipboardError: string;
    editBrief: string;
  };
  footer: {
    tagline: string;
    summary: string;
    productHeading: string;
    resourcesHeading: string;
    legalHeading: string;
    onePager: string;
    roiCalculator: string;
    privacyPolicy: string;
    playStoreLabel: string;
    playStorePending: string;
    appNote: string;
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
      title: "siHR — GPS Attendance, Shift Rosters & Leave Approvals for Multi-Branch Teams",
      description:
        "HR app for multi-branch and shift-based teams: one-tap GPS clock-in, shift rosters, and leave/overtime approvals on iOS, Android, and Web. Live in under 1 day.",
    },
    nav: {
      portals: "Portals",
      features: "Features",
      pricing: "Pricing",
      privacy: "Privacy",
      faq: "FAQ",
      cta: "Request 14-Day Guided Pilot",
      portalSignIn: "Merchant Portal",
      home: "Home",
      switchTheme: "Toggle color theme",
    },
    hero: {
      pill: "Workforce Operations, Verified",
      h1: "Attendance & Leave Approvals Without Excel and WhatsApp Chats.",
      subhead:
        "Built for multi-branch and shift-based teams—retail, F&B, clinics, and logistics. Employees clock in with one tap on their own phones, shifts are planned in minutes, and leave and overtime approvals live in one app on iOS, Android, and Web.",
      ctaPrimary: "Request 14-Day Guided Pilot",
      ctaSecondary: "Estimate Time Saved (ROI Calculator)",
      trustMicro:
        "GPS read only at clock-in/out · Each company's data kept separate & secure · Bilingual EN + ID",
      kpis: [
        { value: "< 1 Day", label: "Setup to first clock-in" },
        { value: "< 3 Sec", label: "Clock-in inside the radius" },
        { value: "0 Hardware", label: "No fingerprint machines" },
        { value: "1 Click", label: "Leave & overtime approval, with notifications" },
      ],
      phoneCaption:
        "Employee app (Android & iOS) · Inside the radius it's one tap; outside, a selfie and a reason are required.",
      phoneAlt:
        "siHR employee app Today screen: today's shift, a large Clock in button, an inside-radius indicator, and a note that location is read only when the button is tapped.",
    },
    problemSolution: {
      kicker: "Why Teams Switch to siHR",
      title: "Stop chasing WhatsApp threads before every payroll cut-off.",
      beforeBadge: "Before · Spreadsheets & Chat",
      beforeItems: [
        "Unverified branch presence: WhatsApp check-ins, paper logs, and costly fingerprint machines per outlet.",
        "Fragile weekly rosters: copy-pasting Excel shift tables creates accidental overlaps and leave conflicts.",
        "Cut-off reconciliation chaos: hours lost tracking leave balances, missed clock-outs, and manual overtime tallies.",
      ],
      afterBadge: "With siHR · Verified & Calm",
      afterItems: [
        "Location-checked clock-in: one tap on employees' own iOS & Android phones, done in under 3 seconds inside the branch radius—no new hardware.",
        "A shift planner that catches clashes: copy last week, reuse templates, plan overnight shifts, and get warned about overlaps and approved leave.",
        "One approval inbox + payroll-ready export: approve requests in a click and export clean Excel/CSV attendance and overtime recaps.",
      ],
    },
    useCases: {
      kicker: "Built for shift-based operations",
      title: "What a working week looks like with siHR",
      subhead:
        "Typical scenarios from the industries we design for. These are examples, not customer testimonials.",
      items: [
        {
          industry: "F&B",
          scenario:
            "Crew across six outlets clock in at their own outlet with one tap. Opening, closing, and weekend shifts are planned per outlet.",
          points: [
            "Area manager sees late arrivals before opening",
            "Overnight closing shifts handled correctly",
          ],
        },
        {
          industry: "Retail",
          scenario:
            "Store staff rotate between morning and evening shifts. HR copies last week's roster and is warned when a shift clashes with approved leave.",
          points: [
            "Clash warnings before the roster goes out",
            "Monthly recap exported for payroll",
          ],
        },
        {
          industry: "Clinics",
          scenario:
            "Nurses and front-desk staff work rotating and overnight shifts. Overtime requests go to the head nurse and are summarised each month.",
          points: ["Overtime rules and daily caps", "Leave balances updated automatically"],
        },
        {
          industry: "Logistics",
          scenario:
            "Drivers and couriers often start the day away from the depot. Clocking in outside the radius needs a selfie and a reason, and the supervisor approves it.",
          points: ["Never locked out in the field", "Selfie, reason, and map pin in one view"],
        },
      ],
    },
    portals: {
      kicker: "One platform, three views",
      title: "The right screen for every role.",
      items: [
        {
          id: "employee",
          tab: "Employee App (Mobile)",
          audience: "For employees · iOS 14+ & Android 8+",
          headline: "Your workday, clear in one tap.",
          subhead:
            "Clock in within 3 seconds inside the radius, check your shift roster, and send leave, overtime, or correction requests from your phone.",
          bullets: [
            "One big Clock in button: inside the radius it's a single tap and approved instantly.",
            "Outside the radius? Take a selfie and add a reason—your manager reviews it, and you're never locked out.",
            "An always-current roster with shifts, days off, public holidays, and overnight shifts.",
            "Leave balances, attachments, cancellations, and forgot-to-clock-in corrections in one place.",
          ],
          privacyNote:
            'Privacy-first: "Your location is read only when you tap the button." Sign in with your company code.',
          imageAlt:
            "Three screens of the siHR employee app: attendance history, Today with the Clock in button, and a leave request.",
        },
        {
          id: "merchant",
          tab: "HR Portal (Web)",
          audience: "For company admins & HR",
          headline: "One calm control center for people, locations, shifts, and approvals.",
          subhead:
            "Manage every branch from a workspace only your company can see—with work locations on a map and Excel/CSV exports.",
          bullets: [
            "Employee directory, bulk Excel/CSV import, invite links, and one-click deactivation when someone leaves.",
            "Work locations on a map: set each branch's pin and radius in metres, and see where people clocked in.",
            "Weekly & monthly roster grid with colour-coded shifts, overnight shifts, copy last week, and clash warnings.",
            "One approval inbox for out-of-radius clock-ins, corrections, leave, and overtime—plus payroll-ready exports.",
          ],
          privacyNote:
            "Role-based access and a full audit log, limited to your company's workspace.",
          imageAlt:
            "siHR HR Portal: a branch work location on a map with its radius, a 7-day shift roster with overnight shifts, and the approval inbox.",
          image: { src: "/images/portal-merchant.svg", width: 1200, height: 760 },
        },
        {
          id: "manager",
          tab: "Managers (Branch)",
          audience: "For managers & branch supervisors · Web & Mobile",
          headline: "See your branch today and clear approvals in one click.",
          subhead:
            "Managers get a live picture of who is present, late, or on leave, and approve their team's requests without chasing chats.",
          bullets: [
            "Today at a glance: present, late, absent, and on leave.",
            "Approve or reject leave, overtime, corrections, and out-of-radius clock-ins with a note—employees are notified.",
            "Out-of-radius requests show the selfie, the reason, and the distance from the branch.",
            "A team roster view to spot gaps before the shift starts.",
          ],
          privacyNote: "Every approval decision is recorded in your company's audit log.",
          imageAlt:
            "siHR manager view: today's branch attendance numbers and an approval inbox with an out-of-radius clock-in, a leave request, and an overtime request.",
        },
      ],
    },
    features: {
      kicker: "Product capabilities & roadmap",
      title: "Everything siHR does today—and what we are building next.",
      items: [
        {
          title: "GPS attendance & branch radius",
          chip: "Available",
          tone: "success",
          desc: "One-tap clock-in inside each branch's radius, approved instantly. Outside the radius the app asks for a selfie and a reason. Fake-GPS apps and weak GPS signals are flagged.",
        },
        {
          title: "Rosters & shifts",
          chip: "Available",
          tone: "success",
          desc: "Colour-coded shift templates with breaks and overnight shifts. Copy last week, bulk-assign, mark holidays, and catch clashes before publishing.",
        },
        {
          title: "Employee records",
          chip: "Available",
          tone: "success",
          desc: "Profiles, departments, positions, work locations, and managers. Bulk Excel/CSV import, invite links, and deactivation when someone leaves.",
        },
        {
          title: "Leave management",
          chip: "Available",
          tone: "success",
          desc: "Paid and unpaid leave types, half-day requests, attachments, and balances that are deducted and restored automatically.",
        },
        {
          title: "Overtime",
          chip: "Available",
          tone: "success",
          desc: "Employees request overtime, managers approve, and rules for minimum duration, daily caps, and rounding keep it consistent.",
        },
        {
          title: "Approvals & notifications",
          chip: "Available",
          tone: "success",
          desc: "One inbox for leave, overtime, corrections, and out-of-radius clock-ins. Employees get push and email notifications on every decision.",
        },
        {
          title: "Reports & export",
          chip: "Available",
          tone: "success",
          desc: "Today's attendance, late list, and pending approvals, plus daily and monthly recaps and overtime summaries exported to Excel/CSV.",
        },
        {
          title: "Payroll, PPh 21 & BPJS",
          chip: "Coming soon",
          tone: "info",
          desc: "Salary runs with PPh 21 and BPJS calculations built on your attendance and overtime data.",
        },
        {
          title: "Face recognition",
          chip: "Coming soon",
          tone: "info",
          desc: "Automatic face matching on clock-in selfies, available on paid plans.",
        },
      ],
      diagramSrc: "/images/geofence-flow.svg",
      diagramCaption:
        "How one clock-in tap flows from the employee's phone to a clean monthly Excel/CSV recap.",
      diagramAlt:
        "Clock-in flow: the employee taps Clock in, siHR checks the location against the branch radius, the clock-in is approved instantly inside the radius or sent for approval with a selfie and reason outside it, and everything ends in an Excel/CSV recap for payroll.",
    },
    roi: {
      kicker: "2-Minute Time & Cost Estimator",
      title: "How many HR hours disappear into attendance Excel & WhatsApp each month?",
      body: "Plug in your employee count, branch count, and weekly recap hours to estimate the HR admin time and cost you could win back each month—in IDR or USD.",
      cta: "Open siHR ROI Calculator",
      secondaryCta: "View Product One-Pager",
      newTabHint: "(opens in a new tab)",
    },
    pricing: {
      kicker: "Pricing",
      title: "Transparent per-employee pricing",
      subhead:
        "Free for up to 5 employees. Save by paying annually. Every paid plan includes every feature—plans differ only by team size.",
      cycleLabel: "Billing period",
      cycles: { monthly: "Monthly", annual: "Annual" },
      cycleHint: {
        monthly: "Pay month to month.",
        annual: "Pay yearly and save up to 2 months.",
      },
      perEmployeeUnit: "/employee/mo",
      totalLine: "{total}/mo for {count} employees",
      billedYearly: "Billed {amount}/year",
      billedMonthly: "Billed monthly",
      savingsBadge: "Save {amount}/year",
      popular: "Most Popular",
      cta: "Request 14-Day Guided Pilot",
      ctaAriaLabel: "Request 14-Day Guided Pilot for the {plan} plan",
      overageLine: "Extra employees {price}/person",
      overageCapLine: "Up to {max} employees (extra {price}/person)",
      planDescriptions: {
        starter: "Small teams with a single work location.",
        basic: "Growing businesses with shifts and a few managers.",
        growth: "Multi-branch teams with rosters and layered approvals.",
        pro: "Large operations across many locations and shifts.",
      },
      paidFeatures: [
        "GPS attendance (selfie outside the radius)",
        "Rosters & shifts",
        "Leave, overtime & correction approvals",
        "Reports & Excel/CSV export",
      ],
      free: {
        name: "Free",
        meta: "Rp 0 · up to {count} employees",
        description: "For small businesses just starting to tidy up attendance. No time limit.",
        features: ["Employee records", "GPS attendance (selfie outside the radius)"],
      },
      enterprise: {
        name: "Enterprise",
        meta: "More than {count} employees",
        description: "Contract pricing for large or multi-entity organisations.",
        features: [
          "Contract pricing by headcount",
          "Every paid-plan feature",
          "Talk through your needs with the siHR team",
        ],
      },
      overageNote: "Extra employees from {price}/person per month.",
      paymentNote:
        "After the pilot, paid plans are billed by invoice and paid via bank Virtual Account. Enterprise is billed by contract.",
    },
    privacyBanner: {
      eyebrow: "Privacy by design",
      title: "Built for Employee Trust—Not 24/7 Surveillance.",
      body: "siHR reads GPS only at the moment an employee taps Clock in or Clock out—no background tracking and no advertising SDKs. Each company's data is kept separate, and the siHR platform team cannot see your employees' personal data unless your company grants time-limited access for support.",
      cta: "Read Full Privacy Policy",
      highlights: [
        "GPS only when tapping clock in/out",
        "No background tracking or ad SDKs",
        "siHR staff can't see your employee data without your permission",
        "Employer-managed deletion & UU PDP aligned",
      ],
    },
    faq: {
      kicker: "Frequently Asked Questions",
      items: [
        {
          q: "Does siHR track employee GPS locations continuously after work hours?",
          a: "No. Location is read only when an employee taps Clock in or Clock out, after a clear consent notice. siHR never requests or runs background location tracking.",
        },
        {
          q: "Does siHR calculate monthly salaries, PPh 21, or BPJS?",
          a: "Not yet—payroll is coming soon. Today siHR focuses on accurate attendance, shift scheduling, leave balances, and overtime rules, and exports clean daily/monthly attendance and approved overtime recaps in Excel/CSV for your payroll process or accountant.",
        },
        {
          q: "Do we need face recognition or fingerprint machines?",
          a: "No. Employees clock in on their own Android 8+ or iOS 14+ phones. siHR checks the location against each branch's radius, flags fake-GPS apps and weak GPS signals, and can lock each account to one phone. Face recognition is coming soon for paid plans.",
        },
        {
          q: "When do employees need to take a selfie?",
          a: "Only when they clock in outside the branch radius. Inside the radius it's a single tap, usually done in under 3 seconds. Outside the radius the app asks for a selfie and a short reason, and the clock-in waits for the manager's approval.",
        },
        {
          q: "What happens if field staff or technicians clock in outside the office radius?",
          a: "They are never locked out. The clock-in is saved as Pending approval with a selfie, a short reason, and the location. The manager approves or rejects it from the approval inbox, and the employee is notified.",
        },
        {
          q: "How is our company's data separated from other companies?",
          a: "Every company works in its own separate workspace, and people only see what their role allows. The siHR platform team cannot see your employees' personal data; if you need hands-on support, you grant time-limited access, and every access is logged.",
        },
        {
          q: "How fast can we launch, and how do employees sign in?",
          a: "Most companies go from setup to first clock-in in under 1 day: import employees from Excel/CSV, drop a pin for each work location, assign shifts, and share invite links. Employees sign in with your company code, work email, and password.",
        },
        {
          q: "How does the 14-day guided pilot work?",
          a: "Fill in the pilot form and tell us which plan interests you. Our team sets up your company code, work locations, and employee import with you, and every feature is open for 14 days across 1–2 branches. Afterwards you choose a plan—Free for up to 5 employees or a paid plan—and your data is kept.",
        },
        {
          q: "What is included in the Free plan?",
          a: "Free covers up to 5 employees with no time limit: employee records and GPS attendance (one tap inside the radius, selfie outside it). Rosters, approvals, and reports are on paid plans. Choose Free in the pilot form and we will set up your account.",
        },
        {
          q: "How do we pay?",
          a: "After the pilot, Starter, Basic, Growth, and Pro are billed monthly or annually by invoice, which you pay via bank Virtual Account. Enterprise is billed by contract.",
        },
        {
          q: "What if we go over our plan's employee limit?",
          a: "You can keep adding employees. Each employee above your plan's quota is billed per person per month, from Rp 23K on Pro (up to 150 employees). If a bigger plan works out cheaper, you can move up.",
        },
        {
          q: "Is our employee data secure and UU PDP compliant?",
          a: "Each company's data is strictly separated, access is limited by role (admin, HR, manager, employee), and important changes are recorded in an audit log. We handle employee personal data in line with Law No. 27 of 2022 on Personal Data Protection (UU PDP).",
        },
      ],
    },
    pilot: {
      kicker: "Guided Onboarding",
      title: "Start with a 14-Day Guided Pilot",
      subhead:
        "Starting on Free, choosing a paid plan, or need Enterprise? Tell us your team size, branches, and the plan you're interested in—we'll set up your company code, work locations, and employee import with you.",
      steps: [
        "1. Share your branch list & employee spreadsheet",
        "2. Receive your company code & HR Portal access",
        "3. First clock-in from employees' phones in < 1 day",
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
        plan: "Plan of interest",
        notes: "Current attendance setup (optional)",
        notesPlaceholder: "e.g. Moving from Excel & WhatsApp across 4 outlets",
      },
      teamSizeOptions: [
        "1–5 employees",
        "6–25 employees",
        "26–100 employees",
        "101–150 employees",
        "150+ employees",
      ],
      branchOptions: ["1–2 branches", "3–5 branches", "6–15 branches", "16+ branches"],
      planOptions: {
        unsure: "Not sure yet",
        gratis: "Free (up to 5 employees)",
        starter: "Starter (10 employees)",
        basic: "Basic (20 employees)",
        growth: "Growth (50 employees)",
        pro: "Pro (100–150 employees)",
        enterprise: "Enterprise (150+ employees)",
      },
      errors: {
        name: "Please enter your name",
        company: "Please enter your company name",
        email: "Please enter a valid work email",
      },
      submit: "Request 14-Day Guided Pilot",
      consent: "By submitting, you agree we may contact you regarding your siHR pilot under our",
      privacyLinkLabel: "Privacy Policy",
      successTitle: "Pilot brief ready to send",
      successBody: `Send your pre-filled pilot brief directly to ${siteConfig.contactEmail} or copy the summary below—our onboarding team responds within 1 business day (WIB).`,
      openEmailCta: `Open Email to ${siteConfig.contactEmail}`,
      copySummaryCta: "Copy Pilot Summary",
      copiedToast: "Pilot brief copied to clipboard.",
      clipboardError: "Clipboard unavailable — please use the email button.",
      editBrief: "Edit brief",
    },
    footer: {
      tagline: "Workforce Operations, Verified.",
      summary:
        "Calm, location-verified attendance, rosters, and approvals for multi-branch teams. Built for Android, iOS, and Web.",
      productHeading: "Platform",
      resourcesHeading: "Tools & Assets",
      legalHeading: "Privacy & Trust",
      onePager: "Product One-Pager",
      roiCalculator: "ROI Calculator",
      privacyPolicy: "Privacy Policy",
      playStoreLabel: "Get siHR on Google Play",
      playStorePending: "Android 8+ & iOS 14+ Employee App",
      appNote: "Company code sign-in · GPS only at clock-in",
      supportHours: "Mon–Fri 09:00–18:00 WIB (UTC+07:00)",
      copyright: "© 2026 siHR. Workforce Operations, Verified.",
    },
  },
  id: {
    seo: {
      title: "siHR — Absensi GPS, Roster Shift & Approval Cuti untuk Tim Multi-Cabang",
      description:
        "Aplikasi HR untuk tim multi-cabang & operasional shift: absen GPS 1 ketuk, roster shift, serta approval cuti/lembur di iOS, Android, dan Web. Siap pakai kurang dari 1 hari.",
    },
    nav: {
      portals: "Portal",
      features: "Fitur",
      pricing: "Harga",
      privacy: "Privasi",
      faq: "FAQ",
      cta: "Ajukan Pilot Terpandu 14 Hari",
      portalSignIn: "Portal HR",
      home: "Beranda",
      switchTheme: "Ubah tema warna",
    },
    hero: {
      pill: "Operasional Tenaga Kerja, Terverifikasi",
      h1: "Absensi & Izin Karyawan Tanpa Excel dan Chat WhatsApp.",
      subhead:
        "Dibuat untuk tim multi-cabang & operasional shift—ritel, F&B, klinik, dan logistik. Karyawan absen 1 ketuk dari HP sendiri, jadwal shift tersusun dalam hitungan menit, dan approval cuti & lembur ada di satu aplikasi iOS, Android, dan Web.",
      ctaPrimary: "Ajukan Pilot Terpandu 14 Hari",
      ctaSecondary: "Hitung Estimasi Hemat Waktu",
      trustMicro:
        "GPS hanya dibaca saat absen · Data tiap perusahaan terpisah & aman · Dwibahasa EN + ID",
      kpis: [
        { value: "< 1 Hari", label: "Dari setup hingga absen pertama" },
        { value: "< 3 Detik", label: "Absen di dalam radius" },
        { value: "0 Hardware", label: "Tanpa mesin fingerprint" },
        { value: "1 Klik", label: "Approval cuti & lembur, dengan notifikasi" },
      ],
      phoneCaption:
        "Aplikasi Karyawan (Android & iOS) · Di dalam radius cukup 1 ketuk; di luar radius wajib selfie + alasan.",
      phoneAlt:
        "Layar Hari Ini aplikasi karyawan siHR: shift hari ini, tombol Absen masuk besar, penanda di dalam radius, dan catatan bahwa lokasi hanya dibaca saat tombol ditekan.",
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
        "Absen dengan cek lokasi: 1 ketuk dari HP iOS & Android karyawan, selesai < 3 detik di dalam radius cabang—tanpa perangkat baru.",
        "Perencana shift yang mendeteksi bentrok: salin minggu lalu, pakai templat, atur shift malam lintas hari, dan dapat peringatan jadwal tumpang tindih atau cuti.",
        "Satu kotak approval + export siap payroll: setujui pengajuan dengan 1 klik dan export rekap absensi & lembur Excel/CSV yang rapi.",
      ],
    },
    useCases: {
      kicker: "Untuk operasional berbasis shift",
      title: "Seperti apa minggu kerja dengan siHR",
      subhead:
        "Contoh skenario dari industri yang kami layani. Ini ilustrasi, bukan testimoni pelanggan.",
      items: [
        {
          industry: "F&B",
          scenario:
            "Kru di enam outlet absen 1 ketuk di outlet masing-masing. Shift buka, tutup, dan akhir pekan diatur per outlet.",
          points: [
            "Area manager melihat siapa yang terlambat sebelum outlet buka",
            "Shift tutup yang melewati tengah malam tercatat benar",
          ],
        },
        {
          industry: "Ritel",
          scenario:
            "Staf toko bergantian shift pagi dan sore. HR menyalin roster minggu lalu dan diberi peringatan jika shift bentrok dengan cuti yang sudah disetujui.",
          points: [
            "Peringatan bentrok sebelum roster dibagikan",
            "Rekap bulanan siap untuk payroll",
          ],
        },
        {
          industry: "Klinik",
          scenario:
            "Perawat dan staf front desk bekerja dengan shift bergilir dan shift malam. Pengajuan lembur masuk ke kepala perawat dan direkap tiap bulan.",
          points: ["Aturan lembur & batas harian", "Saldo cuti diperbarui otomatis"],
        },
        {
          industry: "Logistik",
          scenario:
            "Driver dan kurir sering memulai hari di luar gudang. Absen di luar radius wajib selfie dan alasan, lalu disetujui supervisor.",
          points: [
            "Tidak pernah terblokir di lapangan",
            "Selfie, alasan, dan jarak dalam satu tampilan",
          ],
        },
      ],
    },
    portals: {
      kicker: "Satu platform, tiga tampilan",
      title: "Layar yang pas untuk setiap peran.",
      items: [
        {
          id: "employee",
          tab: "Aplikasi Karyawan (Mobile)",
          audience: "Untuk karyawan · iOS 14+ & Android 8+",
          headline: "Hari kerja Anda, jelas dalam satu ketukan.",
          subhead:
            "Absen kurang dari 3 detik di dalam radius, cek jadwal shift, dan ajukan cuti, lembur, atau koreksi absen dari HP Anda.",
          bullets: [
            "Satu tombol Absen besar: di dalam radius cukup 1 ketuk dan langsung disetujui.",
            "Di luar radius? Ambil selfie dan tulis alasan—atasan meninjaunya, dan Anda tidak pernah terblokir.",
            "Jadwal kerja selalu terbaru: shift, hari libur, libur nasional, dan shift malam.",
            "Saldo cuti, lampiran, pembatalan, dan koreksi lupa absen di satu tempat.",
          ],
          privacyNote:
            'Privasi utama: "Lokasi hanya dibaca saat Anda menekan tombol." Masuk dengan Kode perusahaan.',
          imageAlt:
            "Tiga layar aplikasi karyawan siHR: riwayat absensi, Hari Ini dengan tombol Absen masuk, dan pengajuan cuti.",
        },
        {
          id: "merchant",
          tab: "Portal HR (Web)",
          audience: "Untuk admin perusahaan & HR",
          headline: "Satu pusat kendali untuk karyawan, lokasi kerja, shift, dan approval.",
          subhead:
            "Kelola semua cabang dari ruang kerja yang hanya bisa dilihat perusahaan Anda—lengkap dengan lokasi kerja di peta dan export Excel/CSV.",
          bullets: [
            "Direktori karyawan, impor massal Excel/CSV, tautan undangan, dan nonaktifkan akses saat karyawan resign.",
            "Lokasi kerja di peta: atur titik dan radius (meter) tiap cabang, dan lihat lokasi absen karyawan.",
            "Roster mingguan & bulanan dengan warna shift, shift malam, salin minggu lalu, dan peringatan bentrok.",
            "Satu kotak approval untuk absen di luar radius, koreksi, cuti, dan lembur—plus export siap payroll.",
          ],
          privacyNote:
            "Hak akses sesuai peran dan log audit lengkap, khusus untuk ruang kerja perusahaan Anda.",
          imageAlt:
            "Portal HR siHR: lokasi kerja cabang di peta beserta radiusnya, roster shift 7 hari dengan shift malam, dan kotak approval.",
          image: { src: "/images/portal-merchant-id.svg", width: 1200, height: 760 },
        },
        {
          id: "manager",
          tab: "Manajer (Cabang)",
          audience: "Untuk manajer & supervisor cabang · Web & Mobile",
          headline: "Pantau cabang hari ini dan selesaikan approval dengan 1 klik.",
          subhead:
            "Manajer melihat siapa yang hadir, terlambat, atau cuti, lalu menyetujui pengajuan tim tanpa mengejar chat.",
          bullets: [
            "Ringkasan hari ini: hadir, terlambat, tidak hadir, dan cuti.",
            "Setujui atau tolak cuti, lembur, koreksi, dan absen di luar radius dengan catatan—karyawan langsung dapat notifikasi.",
            "Pengajuan di luar radius menampilkan selfie, alasan, dan jarak dari cabang.",
            "Tampilan roster tim untuk melihat kekosongan sebelum shift dimulai.",
          ],
          privacyNote: "Setiap keputusan approval tercatat di log audit perusahaan Anda.",
          imageAlt:
            "Tampilan manajer siHR: angka kehadiran cabang hari ini dan kotak approval berisi absen di luar radius, pengajuan cuti, dan lembur.",
        },
      ],
    },
    features: {
      kicker: "Kapabilitas Produk & Peta Jalan",
      title: "Semua yang sudah dijalankan siHR—dan yang sedang kami bangun.",
      items: [
        {
          title: "Absensi GPS & radius cabang",
          chip: "Tersedia",
          tone: "success",
          desc: "Absen 1 ketuk di dalam radius tiap cabang, langsung disetujui. Di luar radius aplikasi meminta selfie dan alasan. Aplikasi GPS palsu dan sinyal GPS lemah ditandai.",
        },
        {
          title: "Roster & shift",
          chip: "Tersedia",
          tone: "success",
          desc: "Templat shift berwarna dengan jam istirahat dan shift malam. Salin minggu lalu, assign massal, tandai hari libur, dan cek bentrok sebelum dipublikasikan.",
        },
        {
          title: "Data karyawan",
          chip: "Tersedia",
          tone: "success",
          desc: "Profil, departemen, jabatan, lokasi kerja, dan atasan. Impor massal Excel/CSV, tautan undangan, dan nonaktifkan saat karyawan resign.",
        },
        {
          title: "Manajemen cuti",
          chip: "Tersedia",
          tone: "success",
          desc: "Jenis cuti berbayar dan tidak berbayar, cuti setengah hari, lampiran, serta saldo yang terpotong dan kembali otomatis.",
        },
        {
          title: "Lembur",
          chip: "Tersedia",
          tone: "success",
          desc: "Karyawan mengajukan lembur, atasan menyetujui, dan aturan durasi minimum, batas harian, serta pembulatan menjaga konsistensi.",
        },
        {
          title: "Approval & notifikasi",
          chip: "Tersedia",
          tone: "success",
          desc: "Satu kotak masuk untuk cuti, lembur, koreksi, dan absen di luar radius. Karyawan menerima notifikasi push dan email untuk setiap keputusan.",
        },
        {
          title: "Laporan & export",
          chip: "Tersedia",
          tone: "success",
          desc: "Kehadiran hari ini, daftar terlambat, dan approval tertunda, plus rekap harian, bulanan, dan lembur yang bisa di-export ke Excel/CSV.",
        },
        {
          title: "Payroll, PPh 21 & BPJS",
          chip: "Segera hadir",
          tone: "info",
          desc: "Perhitungan gaji dengan PPh 21 dan BPJS langsung dari data absensi dan lembur Anda.",
        },
        {
          title: "Face recognition",
          chip: "Segera hadir",
          tone: "info",
          desc: "Pencocokan wajah otomatis pada selfie absen, tersedia untuk paket berbayar.",
        },
      ],
      diagramSrc: "/images/geofence-flow-id.svg",
      diagramCaption:
        "Alur satu ketukan absen dari HP karyawan hingga rekap Excel/CSV bulanan yang rapi.",
      diagramAlt:
        "Alur absen: karyawan menekan Absen masuk, siHR mengecek lokasi terhadap radius cabang, absen di dalam radius langsung disetujui sedangkan di luar radius dikirim untuk approval dengan selfie dan alasan, lalu semuanya masuk rekap Excel/CSV untuk payroll.",
    },
    roi: {
      kicker: "Kalkulator Hemat Waktu & Biaya (2 Menit)",
      title: "Berapa jam kerja tim HR yang habis untuk rekap Excel & chat WhatsApp tiap bulan?",
      body: "Masukkan jumlah karyawan, jumlah cabang, dan jam rekap mingguan Anda untuk memperkirakan waktu dan biaya admin HR yang bisa dihemat tiap bulan—dalam IDR atau USD.",
      cta: "Buka Kalkulator ROI siHR",
      secondaryCta: "Lihat Ringkasan Produk",
      newTabHint: "(terbuka di tab baru)",
    },
    pricing: {
      kicker: "Harga",
      title: "Harga per karyawan yang transparan",
      subhead:
        "Gratis s.d. 5 karyawan. Hemat dengan bayar tahunan. Semua paket berbayar punya fitur lengkap—bedanya hanya jumlah karyawan.",
      cycleLabel: "Periode tagihan",
      cycles: { monthly: "Bulanan", annual: "Tahunan" },
      cycleHint: {
        monthly: "Bayar per bulan.",
        annual: "Bayar tahunan, hemat hingga 2 bulan.",
      },
      perEmployeeUnit: "/karyawan/bulan",
      totalLine: "{total}/bulan untuk {count} karyawan",
      billedYearly: "Ditagih {amount}/tahun",
      billedMonthly: "Ditagih bulanan",
      savingsBadge: "Hemat {amount}/tahun",
      popular: "Paling Populer",
      cta: "Ajukan Pilot Terpandu 14 Hari",
      ctaAriaLabel: "Ajukan Pilot Terpandu 14 Hari untuk paket {plan}",
      overageLine: "Karyawan tambahan {price}/orang",
      overageCapLine: "Hingga {max} karyawan (tambahan {price}/orang)",
      planDescriptions: {
        starter: "Tim kecil dengan satu lokasi kerja.",
        basic: "Usaha yang mulai punya shift dan beberapa atasan.",
        growth: "Multi-cabang dengan roster dan approval berlapis.",
        pro: "Operasional besar dengan banyak lokasi dan shift.",
      },
      paidFeatures: [
        "Absensi GPS (selfie jika di luar radius)",
        "Roster & shift",
        "Approval cuti, lembur & koreksi",
        "Laporan & export Excel/CSV",
      ],
      free: {
        name: "Gratis",
        meta: "Rp 0 · hingga {count} karyawan",
        description: "Untuk usaha kecil yang baru mulai merapikan absensi. Tanpa batas waktu.",
        features: ["Data karyawan", "Absensi GPS (selfie jika di luar radius)"],
      },
      enterprise: {
        name: "Enterprise",
        meta: "Lebih dari {count} karyawan",
        description: "Harga kontrak untuk organisasi besar atau grup multi-perusahaan.",
        features: [
          "Harga kontrak sesuai jumlah karyawan",
          "Semua fitur paket berbayar",
          "Diskusi kebutuhan langsung dengan tim siHR",
        ],
      },
      overageNote: "Karyawan tambahan mulai {price}/orang per bulan.",
      paymentNote:
        "Setelah pilot, paket berbayar ditagih lewat invoice yang dibayar via Virtual Account bank. Enterprise ditagih sesuai kontrak.",
    },
    privacyBanner: {
      eyebrow: "Privasi sejak rancangan",
      title: "Dirancang untuk Kepercayaan Karyawan—Bukan Pelacakan 24 Jam.",
      body: "siHR hanya membaca GPS tepat saat karyawan menekan Absen masuk atau Absen pulang—tanpa pelacakan di latar belakang dan tanpa SDK iklan. Data tiap perusahaan terpisah, dan tim platform siHR tidak dapat melihat data pribadi karyawan Anda kecuali perusahaan Anda memberi akses sementara untuk bantuan teknis.",
      cta: "Baca Kebijakan Privasi Lengkap",
      highlights: [
        "GPS hanya saat menekan tombol absen",
        "Tanpa pelacakan 24/7 atau SDK iklan",
        "Tim siHR tidak bisa melihat data karyawan Anda tanpa izin",
        "Penghapusan lewat HR & selaras UU PDP",
      ],
    },
    faq: {
      kicker: "Pertanyaan yang Sering Diajukan",
      items: [
        {
          q: "Apakah siHR melacak lokasi GPS karyawan terus-menerus di luar jam kerja?",
          a: "Tidak. Lokasi hanya dibaca saat karyawan menekan tombol Absen masuk atau Absen pulang, setelah pemberitahuan persetujuan yang jelas. siHR tidak pernah meminta atau menjalankan pelacakan lokasi di latar belakang.",
        },
        {
          q: "Apakah siHR menghitung gaji bulanan, PPh 21, atau BPJS?",
          a: "Belum—payroll segera hadir. Saat ini siHR berfokus pada akurasi absensi, jadwal shift, saldo cuti, dan aturan lembur, lalu meng-export rekap absensi harian/bulanan dan lembur yang disetujui ke Excel/CSV untuk proses payroll atau akuntan Anda.",
        },
        {
          q: "Apakah perusahaan harus membeli mesin sidik jari atau pakai face recognition?",
          a: "Tidak perlu. Karyawan absen dari HP Android 8+ atau iOS 14+ yang sudah dimiliki. siHR mengecek lokasi terhadap radius tiap cabang, menandai aplikasi GPS palsu dan sinyal GPS lemah, dan bisa mengunci tiap akun ke satu HP. Face recognition segera hadir untuk paket berbayar.",
        },
        {
          q: "Kapan karyawan perlu selfie?",
          a: "Hanya saat absen di luar radius cabang. Di dalam radius cukup 1 ketuk, biasanya selesai kurang dari 3 detik. Di luar radius aplikasi meminta selfie dan alasan singkat, lalu absen menunggu approval atasan.",
        },
        {
          q: "Bagaimana jika tim lapangan atau teknisi absen di luar radius kantor?",
          a: "Mereka tidak akan diblokir. Absen tersimpan dengan status Menunggu persetujuan beserta selfie, alasan singkat, dan lokasinya. Atasan menyetujui atau menolak dari kotak approval, dan karyawan mendapat notifikasi.",
        },
        {
          q: "Bagaimana data perusahaan kami dipisahkan dari perusahaan lain?",
          a: "Setiap perusahaan bekerja di ruang kerjanya sendiri yang terpisah, dan pengguna hanya melihat data sesuai perannya. Tim platform siHR tidak dapat melihat data pribadi karyawan Anda; jika butuh bantuan langsung, Anda memberi akses sementara dan setiap akses tercatat.",
        },
        {
          q: "Seberapa cepat kami bisa mulai pakai, dan bagaimana karyawan login?",
          a: "Sebagian besar perusahaan siap absen pertama kurang dari 1 hari: impor karyawan dari Excel/CSV, tentukan titik lokasi kerja, atur shift, dan kirim tautan undangan. Karyawan masuk dengan Kode perusahaan, email kerja, dan kata sandi.",
        },
        {
          q: "Bagaimana cara kerja Pilot Terpandu 14 Hari?",
          a: "Isi formulir pilot dan pilih paket yang Anda minati. Tim kami membantu menyiapkan Kode perusahaan, lokasi kerja, dan impor karyawan, lalu semua fitur aktif selama 14 hari di 1–2 cabang. Setelahnya Anda memilih paket—Gratis untuk hingga 5 karyawan atau paket berbayar—dan data Anda tetap tersimpan.",
        },
        {
          q: "Apa saja isi paket Gratis?",
          a: "Paket Gratis untuk hingga 5 karyawan tanpa batas waktu: data karyawan dan absensi GPS (1 ketuk di dalam radius, selfie di luar radius). Roster, approval, dan laporan ada di paket berbayar. Pilih Gratis di formulir pilot dan kami siapkan akunnya.",
        },
        {
          q: "Bagaimana cara membayar?",
          a: "Setelah pilot, paket Starter, Basic, Growth, dan Pro ditagih bulanan atau tahunan lewat invoice yang dibayar via Virtual Account bank. Enterprise ditagih sesuai kontrak.",
        },
        {
          q: "Bagaimana jika jumlah karyawan melebihi kuota paket?",
          a: "Anda tetap bisa menambah karyawan. Setiap karyawan di atas kuota dikenakan biaya tambahan per orang per bulan, mulai Rp 23rb di paket Pro (hingga 150 karyawan). Jika lebih hemat, Anda bisa naik paket.",
        },
        {
          q: "Apakah data karyawan kami aman dan sesuai UU PDP?",
          a: "Data setiap perusahaan dipisahkan secara ketat, akses dibatasi sesuai peran (admin, HR, atasan, karyawan), dan setiap perubahan penting tercatat di log audit. Kami mengelola data pribadi karyawan dengan mengacu pada UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).",
        },
      ],
    },
    pilot: {
      kicker: "Onboarding Terpandu",
      title: "Mulai dengan Pilot Terpandu 14 Hari",
      subhead:
        "Mau mulai dari paket Gratis, memilih paket berbayar, atau butuh Enterprise? Ceritakan jumlah karyawan, cabang, dan paket yang Anda minati—kami bantu menyiapkan Kode perusahaan, lokasi kerja, dan impor karyawan.",
      steps: [
        "1. Kirim daftar cabang & spreadsheet karyawan",
        "2. Terima Kode perusahaan & akses Portal HR",
        "3. Absen pertama dari HP karyawan < 1 hari",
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
        plan: "Paket yang diminati",
        notes: "Proses absen saat ini (opsional)",
        notesPlaceholder: "cth. Pindah dari Excel & WhatsApp di 4 cabang",
      },
      teamSizeOptions: [
        "1–5 karyawan",
        "6–25 karyawan",
        "26–100 karyawan",
        "101–150 karyawan",
        "150+ karyawan",
      ],
      branchOptions: ["1–2 cabang", "3–5 cabang", "6–15 cabang", "16+ cabang"],
      planOptions: {
        unsure: "Belum yakin",
        gratis: "Gratis (hingga 5 karyawan)",
        starter: "Starter (10 karyawan)",
        basic: "Basic (20 karyawan)",
        growth: "Growth (50 karyawan)",
        pro: "Pro (100–150 karyawan)",
        enterprise: "Enterprise (150+ karyawan)",
      },
      errors: {
        name: "Mohon isi nama Anda",
        company: "Mohon isi nama perusahaan",
        email: "Mohon isi email kerja yang valid",
      },
      submit: "Ajukan Pilot Terpandu 14 Hari",
      consent:
        "Dengan mengirim formulir ini, Anda setuju kami menghubungi Anda terkait pilot siHR sesuai",
      privacyLinkLabel: "Kebijakan Privasi",
      successTitle: "Ringkasan pilot siap dikirim",
      successBody: `Kirim ringkasan pilot yang sudah terisi ke ${siteConfig.contactEmail} atau salin detail di bawah—tim onboarding kami membalas dalam 1 hari kerja (WIB).`,
      openEmailCta: `Kirim Email ke ${siteConfig.contactEmail}`,
      copySummaryCta: "Salin Ringkasan Pilot",
      copiedToast: "Ringkasan pilot disalin.",
      clipboardError: "Clipboard tidak tersedia — silakan gunakan tombol email.",
      editBrief: "Ubah ringkasan",
    },
    footer: {
      tagline: "Operasional Tenaga Kerja, Terverifikasi.",
      summary:
        "Absensi terverifikasi lokasi, roster, dan approval yang tenang untuk tim multi-cabang. Tersedia di Android, iOS, dan Web.",
      productHeading: "Platform",
      resourcesHeading: "Alat & Materi",
      legalHeading: "Privasi & Kepercayaan",
      onePager: "Ringkasan Produk",
      roiCalculator: "Kalkulator ROI",
      privacyPolicy: "Kebijakan Privasi",
      playStoreLabel: "Unduh siHR di Google Play",
      playStorePending: "Aplikasi Karyawan Android 8+ & iOS 14+",
      appNote: "Login dengan Kode perusahaan · GPS hanya saat absen",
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
      "Zero ad trackers: No advertising IDs, no third-party advertising tools, and no automatic crash-reporting or analytics tools in the mobile app.",
      "Each company's data is kept separate: no company can see another's data, and siHR staff cannot see your employees' personal data by default.",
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
          "Captured strictly when you tap Clock in or Clock out (after an explicit location notice) so our server can check that you are within your work location's radius and detect fake (spoofed) locations. Never collected in the background.",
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
        data: "A random device ID created when the app is installed; login keys stored in your phone's secure storage (not included in cloud backups); browser/app type and IP address in security and activity logs",
        purpose:
          "Generated on install for session security, limiting repeated login attempts, activity records, and optionally locking each account to one phone to prevent cheating.",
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
          "For Workplace & Employee Data: Your employer or organization (the Tenant) is the Data Controller. Your employer determines who is onboarded, sets work location geofences and attendance policies, and manages shift, leave, and overtime approvals. siHR acts as the Data Processor, processing workplace records strictly on your employer's behalf, kept separate from every other company's data.",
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
          "Automatic crash-reporting or analytics tools (not used in the current release; this policy will be updated before any such tool is added).",
        ],
      },
      {
        id: "sharing",
        title: "4. How Data Is Shared & Who Can See It",
        paragraphs: [
          "We never sell personal data or share it with advertisers. Access is bounded strictly by role and tenant:",
        ],
        bullets: [
          "Your Employer (Tenant Admin, HR & Assigned Managers): Profile, attendance records, clock-in map coordinates, leave, overtime, and correction logs are visible only to authorized users in your own company. Managers view records for their assigned team.",
          "siHR Staff (No Access by Default, Every Support Visit Recorded): siHR's admin, support, and finance staff cannot see employees' personal or location data by default—they only see company-level totals and plan limits. If support needs to look inside your company's account to fix a problem, your company must give explicit permission first, the access is time-limited, and it is permanently recorded in our audit log.",
          "Essential Infrastructure Providers: Data is processed on encrypted servers, databases and file storage, and phone notification services (Google Firebase / Apple Push Notification service) strictly to operate the service.",
        ],
      },
      {
        id: "security",
        title: "5. Security Safeguards",
        paragraphs: [
          "We protect workplace and account data using defense-in-depth engineering controls:",
        ],
        bullets: [
          "Data is encrypted while being sent (HTTPS) and while stored on our servers.",
          "Each company's data is kept separate inside our database. The system identifies your company from your secure login issued by our server, never from information the app or browser could alter.",
          "Login keys and device IDs are stored in your phone's secure storage (Android Keystore / iOS Keychain) and are excluded from Android cloud backups.",
          "Login and password-reset screens do not reveal whether a company or email is registered, and siHR admin accounts must use two-step verification (2FA).",
        ],
      },
      {
        id: "retention-deletion",
        title: "6. Data Retention & Deletion Requests",
        paragraphs: [
          "Retention During Active Employment: Workplace records are retained while your employer's company account is active or as needed to comply with applicable labor, tax, and recordkeeping laws (including Indonesian Law No. 27 of 2022 on Personal Data Protection / UU PDP).",
          "When a Company Account Ends: A company account moves from Trial → Active → Suspended → Terminated. Once terminated, all logins and system access for that company are blocked immediately, and employers may request full deletion after completing any required data export.",
          "Important Note on Account & Data Deletion: siHR is an employer-provisioned B2B platform and does not currently expose an automated self-service deletion button inside the mobile app.",
        ],
        bullets: [
          "For Employees (Primary Path): Submit account deactivation, correction, or data erasure requests directly to your Employer's HR Department or Company Admin. HR can immediately deactivate login access and take employee records out of active use (archived, not yet permanently erased), and escalate full erasure requests to siHR.",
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
      "Tanpa pelacak iklan: Tidak ada ID iklan (AD_ID), tidak ada alat iklan pihak ketiga, dan belum ada alat pelaporan kerusakan atau analitik otomatis di aplikasi mobile.",
      "Data tiap perusahaan terpisah: tidak ada perusahaan yang bisa melihat data perusahaan lain, dan staf siHR tidak bisa melihat data pribadi karyawan Anda secara bawaan.",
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
          "Diambil tepat saat Anda menekan tombol Absen masuk atau Absen pulang (setelah pemberitahuan izin lokasi) agar server kami dapat memastikan Anda berada dalam radius lokasi kerja dan mendeteksi lokasi palsu. Tidak pernah dikumpulkan di latar belakang.",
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
        data: "ID perangkat acak yang dibuat saat aplikasi dipasang; kunci login disimpan di penyimpanan aman ponsel (tidak ikut dicadangkan ke cloud); jenis browser/aplikasi dan alamat IP pada catatan keamanan dan aktivitas",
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
          "Untuk Data Kerja & Karyawan: Perusahaan atau pemberi kerja Anda (Tenant) bertindak sebagai Pengendali Data (Data Controller). Perusahaan Anda menentukan karyawan yang didaftarkan, mengatur lokasi kerja dan geofence, serta mengelola persetujuan shift, cuti, dan lembur. siHR bertindak sebagai Prosesor Data (Data Processor) yang memproses data kerja semata-mata atas nama perusahaan Anda, terpisah dari data perusahaan lain.",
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
          "Alat pelaporan kerusakan atau analitik otomatis (belum digunakan di rilis saat ini; kebijakan ini akan diperbarui sebelum alat semacam itu ditambahkan).",
        ],
      },
      {
        id: "sharing",
        title: "4. Pembagian Data & Pihak yang Dapat Mengakses",
        paragraphs: [
          "Kami tidak pernah menjual data pribadi atau membagikannya kepada pengiklan. Akses dibatasi ketat berdasarkan peran dan tenant:",
        ],
        bullets: [
          "Perusahaan Anda (Admin Perusahaan, HR & Manajer Terkait): Profil, riwayat absen, titik koordinat absen, cuti, lembur, dan koreksi hanya dapat dilihat oleh pengguna berwenang di perusahaan Anda sendiri. Manajer hanya melihat data timnya.",
          "Staf siHR (Tanpa Akses Bawaan, Setiap Bantuan Tercatat): Staf admin, dukungan, dan keuangan siHR tidak bisa melihat data pribadi atau lokasi karyawan secara bawaan—mereka hanya melihat angka total per perusahaan dan batas paket. Jika tim dukungan perlu melihat akun perusahaan Anda untuk memperbaiki masalah, perusahaan Anda harus memberi izin terlebih dahulu, aksesnya dibatasi waktu, dan tercatat permanen di catatan audit kami.",
          "Penyedia Infrastruktur Inti: Data diproses melalui server terenkripsi, basis data dan penyimpanan file, serta layanan notifikasi ponsel (Google Firebase / Apple Push Notification service) semata-mata untuk menjalankan layanan.",
        ],
      },
      {
        id: "security",
        title: "5. Perlindungan Keamanan",
        paragraphs: ["Kami melindungi data kerja dan akun dengan kontrol keamanan berlapis:"],
        bullets: [
          "Data dienkripsi saat dikirim (HTTPS) dan saat disimpan di server kami.",
          "Data tiap perusahaan dipisahkan di dalam basis data kami. Sistem mengenali perusahaan Anda dari login aman yang diterbitkan server kami, bukan dari informasi yang bisa diubah di aplikasi atau browser.",
          "Kunci login dan ID perangkat disimpan di penyimpanan aman ponsel (Android Keystore / iOS Keychain) dan tidak ikut dicadangkan ke cloud Android.",
          "Halaman login dan lupa kata sandi tidak menunjukkan apakah suatu perusahaan atau email terdaftar, dan akun admin siHR wajib memakai verifikasi dua langkah (2FA).",
        ],
      },
      {
        id: "retention-deletion",
        title: "6. Retensi Data & Permintaan Penghapusan",
        paragraphs: [
          "Retensi Selama Masa Aktif: Data kerja disimpan selama akun perusahaan Anda masih aktif atau sesuai kebutuhan kepatuhan hukum ketenagakerjaan dan pelindungan data yang berlaku (termasuk UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi / UU PDP).",
          "Saat Akun Perusahaan Berakhir: Status akun perusahaan bergerak dari Trial → Aktif → Ditangguhkan → Dihentikan. Saat dihentikan, seluruh login dan akses sistem perusahaan tersebut langsung diblokir, dan perusahaan dapat meminta penghapusan penuh setelah menyelesaikan ekspor data yang diperlukan.",
          "Catatan Penting Penghapusan Akun & Data: siHR adalah platform B2B yang disediakan oleh pemberi kerja dan saat ini belum menyediakan tombol penghapusan akun mandiri otomatis di dalam aplikasi mobile.",
        ],
        bullets: [
          "Untuk Karyawan (Jalur Utama): Ajukan permintaan penonaktifan akun, koreksi data, atau penghapusan data langsung ke Departemen HR atau Admin Perusahaan Anda. HR dapat langsung menonaktifkan akses login serta mengeluarkan data karyawan dari penggunaan aktif (diarsipkan, belum dihapus permanen), dan meneruskan permintaan penghapusan penuh ke siHR.",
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
      body: "Untuk pertanyaan privasi, eskalasi ekspor/penghapusan data perusahaan, atau verifikasi Keamanan Data Google Play:",
      emailLabel: "Email",
      hoursLabel: "Jam Layanan",
      hoursValue: "Senin–Jumat, 09:00–18:00 WIB (UTC+07:00), Jakarta, Indonesia",
    },
  },
};

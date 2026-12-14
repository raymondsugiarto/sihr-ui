import type { Metadata } from "next";
import { PrivacyPolicyView } from "@/components/privacy/privacy-policy-view";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How siHR collects, isolates, stores, and protects personal data across the Employee Mobile App (iOS & Android), HR Merchant Portal, HR SaaS Admin, and website.",
  alternates: { canonical: "/privacy-policy" },
  robots: { index: true, follow: true },
};

export default function PrivacyPolicyPage() {
  return <PrivacyPolicyView />;
}

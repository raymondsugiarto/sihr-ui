import type { Metadata } from "next";
import { LandingView } from "@/components/landing/landing-view";

export const metadata: Metadata = {
  title: "siHR — Workforce Operations, Verified | GPS Attendance, Rosters & Approvals",
  description:
    "Multi-tenant HR SaaS for growing multi-branch teams. Sub-3-second GPS geofenced attendance, shift rostering, and unified leave/overtime approvals across iOS, Android, and Web—live in under 1 day.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return <LandingView />;
}

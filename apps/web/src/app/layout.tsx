import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: "siHR — Workforce Operations, Verified | GPS Attendance, Rosters & Approvals",
    template: "%s · siHR",
  },
  description:
    "Multi-tenant HR SaaS for growing multi-branch teams. Sub-3-second GPS geofenced attendance, shift rostering, and unified leave/overtime approvals across iOS, Android, and Web—live in under 1 day.",
  icons: {
    icon: [
      { url: "/brand/sihr-favicon.svg", type: "image/svg+xml" },
      { url: "/brand/sihr-favicon-64.png", sizes: "64x64", type: "image/png" },
    ],
    apple: "/brand/sihr-app-icon-1024.png",
  },
  openGraph: {
    type: "website",
    siteName: "siHR",
    title: "siHR — Workforce Operations, Verified",
    description:
      "GPS geofenced attendance, shift rosters, and unified leave/overtime approvals across iOS, Android, and Web—live in under 1 day.",
    images: [
      {
        url: "/images/og-image.png",
        width: 1200,
        height: 630,
        alt: "siHR — Workforce Operations, Verified",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "siHR — Workforce Operations, Verified",
    description:
      "Sub-3-second GPS geofenced attendance, shift rostering, and unified approvals across Android, iOS, and Web.",
    images: ["/images/og-image.png"],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-foreground min-h-dvh font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

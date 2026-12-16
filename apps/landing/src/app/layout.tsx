import type { Metadata } from "next";
import "./globals.css";
import { siteConfig } from "@/lib/site-config";

const description =
  "Aplikasi HR untuk absensi selfie + GPS, roster shift, data karyawan, approval cuti & lembur, serta laporan. Mulai Rp 20rb per karyawan. Coba gratis 30 hari.";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: "siHR — Absensi GPS, roster & approval mulai Rp 20rb per karyawan",
    template: "%s · siHR",
  },
  description,
  icons: { icon: [{ url: "/brand/sihr-favicon.svg", type: "image/svg+xml" }] },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "siHR",
    title: "siHR — Mulai Rp 20rb per karyawan",
    description,
  },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className="bg-background text-foreground min-h-dvh font-sans antialiased">
        {children}
      </body>
    </html>
  );
}

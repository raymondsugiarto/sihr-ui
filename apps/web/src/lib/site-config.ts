const DEFAULT_SITE_URL = "https://sihr.b8space.com";
const DEFAULT_CONTACT_EMAIL = "hi.b8space@gmail.com";

const merchantUrl = (process.env.NEXT_PUBLIC_MERCHANT_URL?.trim() || "").replace(/\/+$/, "");

export const siteConfig = {
  name: "siHR",
  tagline: "Workforce Operations, Verified.",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL,
  merchantUrl,
  /** Merchant Portal self-serve sign-up (`apps/merchant` `(auth)/signup`); empty when no portal URL. */
  signupUrl: merchantUrl ? `${merchantUrl}/signup` : "",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || DEFAULT_CONTACT_EMAIL,
  playStoreUrl: process.env.NEXT_PUBLIC_PLAY_STORE_URL?.trim() || "",
  effectiveDateEn: "December 14, 2026",
  effectiveDateId: "14 Desember 2026",
} as const;

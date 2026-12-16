const DEFAULT_SITE_URL = "https://sihr.b8space.com";
const DEFAULT_MERCHANT_URL = "https://sihr.b8space.com/merchant";
const DEFAULT_CONTACT_EMAIL = "hi.b8space@gmail.com";

function trimSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

const merchantUrl = trimSlash(process.env.NEXT_PUBLIC_MERCHANT_URL?.trim() || DEFAULT_MERCHANT_URL);
const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || DEFAULT_CONTACT_EMAIL;

export const siteConfig = {
  name: "siHR",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL,
  /** Merchant Portal self-serve sign-up: `apps/merchant/src/app/(auth)/signup`. */
  signupUrl: `${merchantUrl}/signup`,
  /** Merchant Portal company-code login: `apps/merchant/src/app/(auth)/login`. */
  loginUrl: `${merchantUrl}/login`,
  contactEmail,
  contactUrl: `mailto:${contactEmail}?subject=${encodeURIComponent("siHR Enterprise")}`,
} as const;

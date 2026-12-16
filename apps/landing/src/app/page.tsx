import { CtaBand } from "@/components/landing/cta-band";
import { FaqSection } from "@/components/landing/faq-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { HeroSection } from "@/components/landing/hero-section";
import { PricingSection } from "@/components/landing/pricing-section";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";

export default function HomePage() {
  return (
    <>
      <a
        href="#konten"
        className="bg-primary text-primary-foreground sr-only z-50 rounded-lg px-4 py-3 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Langsung ke konten
      </a>
      <SiteHeader />
      <main id="konten">
        <HeroSection />
        <FeaturesSection />
        <PricingSection />
        <FaqSection />
        <CtaBand />
      </main>
      <SiteFooter />
    </>
  );
}

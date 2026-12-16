import { FREE_TRIAL_DAYS } from "@/lib/pricing";
import { siteConfig } from "@/lib/site-config";
import { CtaLink } from "./cta-link";

export function CtaBand() {
  return (
    <section aria-labelledby="cta-title" className="px-4 pb-16 sm:px-6 md:pb-24">
      <div className="bg-primary text-primary-foreground mx-auto max-w-6xl rounded-2xl px-6 py-12 text-center md:py-16">
        <h2 id="cta-title" className="text-h1 font-bold tracking-tight text-balance">
          Coba gratis {FREE_TRIAL_DAYS} hari, tanpa kartu kredit
        </h2>
        <p className="text-body-lg mx-auto mt-3 max-w-xl opacity-90">
          Siapkan perusahaan, lokasi kerja, dan undang karyawan dalam satu hari.
        </p>
        <CtaLink size="lg" variant="secondary" href={siteConfig.signupUrl} className="mt-8">
          Mulai coba gratis
        </CtaLink>
      </div>
    </section>
  );
}

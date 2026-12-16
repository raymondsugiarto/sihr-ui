import { formatRupiahShort } from "@/lib/format";
import { FREE_TRIAL_DAYS, lowestOverage } from "@/lib/pricing";
import { siteConfig } from "@/lib/site-config";
import { PricingPlans } from "./pricing-plans";

export function PricingSection() {
  return (
    <section
      id="harga"
      aria-labelledby="harga-title"
      className="bg-muted/50 border-border scroll-mt-16 border-y py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="harga-title" className="text-h1 font-bold tracking-tight">
            Harga jujur, bayar per karyawan
          </h2>
          <p className="text-body-lg text-text-muted mt-3">
            Semua paket berbayar punya fitur lengkap — bedanya hanya jumlah karyawan.{" "}
            <a
              href={siteConfig.signupUrl}
              className="text-primary font-medium underline underline-offset-4"
            >
              Coba gratis {FREE_TRIAL_DAYS} hari, tanpa kartu kredit
            </a>
            .
          </p>
        </div>
        <PricingPlans />
        <p className="text-body text-text-muted mt-8 text-center">
          Karyawan tambahan mulai {formatRupiahShort(lowestOverage())}/orang per bulan. Pembayaran
          via Virtual Account DOKU.
        </p>
      </div>
    </section>
  );
}

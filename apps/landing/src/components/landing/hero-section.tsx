import { CheckIcon } from "lucide-react";
import { formatRupiahShort } from "@/lib/format";
import { FREE_TRIAL_DAYS, lowestPerEmployee } from "@/lib/pricing";
import { siteConfig } from "@/lib/site-config";
import { CtaLink } from "./cta-link";

const POINTS = [
  "Absensi selfie + GPS dari HP",
  "Roster shift & approval dalam satu aplikasi",
  "Laporan kehadiran siap export ke Excel",
];

export function HeroSection() {
  return (
    <section aria-labelledby="hero-title" className="from-primary/10 bg-linear-to-b to-transparent">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <p className="text-small text-primary font-semibold tracking-wide uppercase">
            Aplikasi HR untuk UMKM & multi-cabang
          </p>
          <h1
            id="hero-title"
            className="text-display mt-3 font-bold tracking-tight text-balance sm:text-5xl sm:leading-tight"
          >
            Mulai {formatRupiahShort(lowestPerEmployee())} per karyawan
          </h1>
          <p className="text-body-lg text-text-muted mt-4 max-w-xl text-pretty">
            siHR merapikan absensi, jadwal shift, data karyawan, dan persetujuan cuti &amp; lembur —
            tanpa spreadsheet, tanpa mesin fingerprint.
          </p>
          <ul className="mt-6 space-y-2">
            {POINTS.map((p) => (
              <li key={p} className="text-body flex items-start gap-2">
                <CheckIcon aria-hidden className="text-success mt-0.5 size-4 shrink-0" />
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <CtaLink size="lg" href={siteConfig.signupUrl}>
              Coba gratis {FREE_TRIAL_DAYS} hari
            </CtaLink>
            <CtaLink size="lg" variant="outline" href="#harga">
              Lihat harga
            </CtaLink>
          </div>
          <p className="text-small text-text-muted mt-3">
            Tanpa kartu kredit. Semua fitur aktif selama masa coba.
          </p>
        </div>
        <HeroCard />
      </div>
    </section>
  );
}

/** Illustrative clock-in card built from tokens (no screenshot dependency). */
function HeroCard() {
  return (
    <div
      aria-hidden
      className="bg-card ring-foreground/10 mx-auto w-full max-w-sm rounded-2xl p-5 shadow-xl ring-1"
    >
      <div className="flex items-center justify-between">
        <p className="text-small text-text-muted">Senin, 07:58</p>
        <span className="text-caption bg-success/15 text-success rounded-full px-2 py-0.5 font-medium">
          Dalam area
        </span>
      </div>
      <p className="text-h2 mt-2 font-semibold">Absen masuk</p>
      <div className="bg-muted mt-4 grid aspect-[4/3] place-items-center rounded-xl">
        <div className="relative">
          <span className="bg-primary/20 absolute -inset-8 rounded-full" />
          <span className="bg-primary/30 absolute -inset-4 rounded-full" />
          <span className="bg-primary ring-background relative block size-4 rounded-full ring-4" />
        </div>
      </div>
      <dl className="text-small mt-4 grid grid-cols-2 gap-3">
        <div>
          <dt className="text-text-muted">Lokasi</dt>
          <dd className="font-medium">Cabang Kemang</dd>
        </div>
        <div>
          <dt className="text-text-muted">Shift</dt>
          <dd className="font-medium">Pagi · 08:00–16:00</dd>
        </div>
      </dl>
      <div className="bg-primary text-primary-foreground text-body mt-4 rounded-lg py-3 text-center font-medium">
        Ambil selfie &amp; absen
      </div>
    </div>
  );
}

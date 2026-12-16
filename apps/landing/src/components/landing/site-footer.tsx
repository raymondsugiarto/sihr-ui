import { siteConfig } from "@/lib/site-config";

const LINKS = [
  { href: "#fitur", label: "Fitur" },
  { href: "#harga", label: "Harga" },
  { href: "#faq", label: "FAQ" },
];

export function SiteFooter() {
  const year = new Date().getFullYear();
  const linkClass =
    "hover:text-foreground focus-visible:ring-ring/50 inline-flex min-h-11 items-center rounded-md outline-none focus-visible:ring-3";
  return (
    <footer className="border-border text-body text-text-muted border-t">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG wordmark */}
          <img src="/brand/sihr-logo-primary.svg" alt="siHR" className="h-10 w-auto dark:invert" />
          <p className="mt-2 max-w-xs">
            Aplikasi HR untuk absensi, roster, dan approval karyawan di Indonesia.
          </p>
        </div>
        <nav aria-label="Tautan footer">
          <h2 className="text-small text-foreground font-semibold">Produk</h2>
          <ul className="mt-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} className={linkClass}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="text-small text-foreground font-semibold">Akun & kontak</h2>
          <ul className="mt-2">
            <li>
              <a href={siteConfig.signupUrl} className={linkClass}>
                Daftar
              </a>
            </li>
            <li>
              <a href={siteConfig.loginUrl} className={linkClass}>
                Masuk
              </a>
            </li>
            <li>
              <a href={`mailto:${siteConfig.contactEmail}`} className={linkClass}>
                {siteConfig.contactEmail}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="border-border text-small border-t px-4 py-6 text-center">
        © {year} siHR. Semua hak dilindungi.
      </p>
    </footer>
  );
}

import { siteConfig } from "@/lib/site-config";
import { CtaLink } from "./cta-link";

const NAV = [
  { href: "#fitur", label: "Fitur" },
  { href: "#harga", label: "Harga" },
  { href: "#faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="bg-background/90 border-border sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <a
          href="#"
          className="focus-visible:ring-ring/50 rounded-md outline-none focus-visible:ring-3"
          aria-label="siHR — kembali ke atas"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG wordmark */}
          <img src="/brand/sihr-logo-primary.svg" alt="" className="h-10 w-auto dark:invert" />
        </a>
        <nav aria-label="Navigasi utama" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="text-body hover:bg-muted focus-visible:ring-ring/50 inline-flex h-11 items-center rounded-lg px-3 font-medium outline-none focus-visible:ring-3"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <CtaLink variant="ghost" href={siteConfig.loginUrl} className="hidden sm:inline-flex">
            Masuk
          </CtaLink>
          <CtaLink href={siteConfig.signupUrl}>Coba gratis</CtaLink>
        </div>
      </div>
    </header>
  );
}

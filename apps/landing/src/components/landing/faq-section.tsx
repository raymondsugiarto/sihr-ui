import { ChevronDownIcon } from "lucide-react";
import { formatRupiahShort } from "@/lib/format";
import { FREE_TRIAL_DAYS, lowestOverage, plans } from "@/lib/pricing";

const freePlan = plans.find((p) => p.kind === "free");
const freeLimit = freePlan?.kind === "free" ? freePlan.maxEmployees : 5;

const FAQ: { q: string; a: string }[] = [
  {
    q: `Bagaimana cara kerja coba gratis ${FREE_TRIAL_DAYS} hari?`,
    a: `Daftar dengan nama perusahaan dan email — tanpa kartu kredit. Selama ${FREE_TRIAL_DAYS} hari semua fitur aktif. Setelah masa coba berakhir dan Anda belum memilih paket, akun otomatis pindah ke paket Gratis dan semua data tetap tersimpan.`,
  },
  {
    q: "Apa saja isi paket Gratis?",
    a: `Paket Gratis untuk hingga ${freeLimit} karyawan, berlaku tanpa batas waktu, dengan fitur dasar: data karyawan dan absensi selfie + GPS. Upgrade kapan saja untuk membuka roster, approval, dan laporan.`,
  },
  {
    q: "Bagaimana cara membayar?",
    a: "Paket Starter, Basic, Growth, dan Pro dibayar melalui Virtual Account DOKU dari bank pilihan Anda, bulanan atau tahunan. Paket aktif otomatis setelah pembayaran terkonfirmasi. Enterprise menggunakan kontrak tersendiri.",
  },
  {
    q: "Bagaimana jika jumlah karyawan melebihi kuota paket?",
    a: `Anda tetap bisa menambah karyawan. Setiap karyawan di atas kuota dikenakan biaya tambahan per orang per bulan, mulai ${formatRupiahShort(lowestOverage())} di paket Pro (hingga 150 karyawan). Jika lebih hemat, Anda bisa naik paket kapan saja.`,
  },
  {
    q: "Apakah data karyawan kami aman?",
    a: "Data setiap perusahaan dipisahkan secara ketat, akses dibatasi sesuai peran (admin, HR, atasan, karyawan), dan setiap perubahan penting tercatat di audit log. Kami mengelola data pribadi karyawan dengan mengacu pada UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).",
  },
];

export function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-16 py-16 md:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h2 id="faq-title" className="text-h1 text-center font-bold tracking-tight">
          Pertanyaan yang sering diajukan
        </h2>
        <div className="divide-border border-border mt-10 divide-y border-y">
          {FAQ.map((item) => (
            <details key={item.q} className="group">
              <summary className="text-body-lg focus-visible:ring-ring/50 flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-4 font-medium outline-none focus-visible:ring-3 [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDownIcon
                  aria-hidden
                  className="text-text-muted size-5 shrink-0 transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="text-body text-text-muted pb-5">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

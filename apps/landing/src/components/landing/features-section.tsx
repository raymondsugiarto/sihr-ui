import type { LucideIcon } from "lucide-react";
import {
  CalendarRangeIcon,
  CheckCheckIcon,
  FileSpreadsheetIcon,
  MapPinnedIcon,
  UsersIcon,
} from "lucide-react";

interface Feature {
  icon: LucideIcon;
  title: string;
  desc: string;
  points: string[];
}

const FEATURES: Feature[] = [
  {
    icon: MapPinnedIcon,
    title: "Absensi selfie + GPS",
    desc: "Karyawan absen dari HP dengan selfie dan lokasi. Radius kantor atau cabang dicek otomatis di server.",
    points: [
      "Geofence per lokasi kerja",
      "Deteksi lokasi palsu",
      "Di luar area? Wajib alasan & approval",
    ],
  },
  {
    icon: CalendarRangeIcon,
    title: "Roster & shift",
    desc: "Susun jadwal mingguan dalam hitungan menit, termasuk shift malam yang melewati tengah malam.",
    points: [
      "Template shift berwarna",
      "Salin minggu lalu & assign massal",
      "Hari libur & cek bentrok jadwal",
    ],
  },
  {
    icon: UsersIcon,
    title: "Data karyawan",
    desc: "Satu tempat untuk profil, jabatan, departemen, atasan langsung, dan dokumen karyawan.",
    points: ["Import & export CSV", "Lampiran KTP / kontrak", "Riwayat perubahan (audit log)"],
  },
  {
    icon: CheckCheckIcon,
    title: "Approval",
    desc: "Cuti, lembur, dan koreksi absensi masuk ke satu kotak persetujuan untuk atasan dan HR.",
    points: [
      "Saldo cuti terpotong otomatis",
      "Aturan lembur & batas harian",
      "Notifikasi ke pemohon",
    ],
  },
  {
    icon: FileSpreadsheetIcon,
    title: "Laporan & export",
    desc: "Rekap kehadiran harian dan bulanan — terlambat, pulang cepat, tidak hadir — siap untuk payroll.",
    points: ["Export Excel / CSV", "Peta lokasi absen", "Ringkasan lembur bulanan"],
  },
];

export function FeaturesSection() {
  return (
    <section id="fitur" aria-labelledby="fitur-title" className="scroll-mt-16 py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 id="fitur-title" className="text-h1 font-bold tracking-tight">
            Semua yang tim HR butuhkan setiap hari
          </h2>
          <p className="text-body-lg text-text-muted mt-3">
            Dari absen pagi sampai rekap akhir bulan, di web dan aplikasi Android / iOS.
          </p>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.title} className="bg-card ring-foreground/10 rounded-xl p-6 ring-1">
              <span className="bg-primary/10 text-primary grid size-11 place-items-center rounded-lg">
                <f.icon aria-hidden className="size-5" />
              </span>
              <h3 className="text-h3 mt-4 font-semibold">{f.title}</h3>
              <p className="text-body text-text-muted mt-2">{f.desc}</p>
              <ul className="text-body mt-4 space-y-1.5">
                {f.points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <span aria-hidden className="text-primary">
                      •
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

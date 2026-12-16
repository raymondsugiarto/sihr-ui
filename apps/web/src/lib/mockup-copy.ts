import type { Locale } from "@hr/core/locale";

export type MockTone = "success" | "warning" | "info" | "neutral";

export interface MockupCopy {
  today: {
    portal: string;
    greeting: string;
    date: string;
    time: string;
    shiftLabel: string;
    shiftValue: string;
    clockIn: string;
    clockOut: string;
    notYet: string;
    inRadius: string;
    button: string;
    correction: string;
    roster: string;
    privacy: string;
  };
  history: {
    title: string;
    month: string;
    rows: Array<{ date: string; shift: string; time: string; status: string; tone: MockTone }>;
  };
  leave: {
    title: string;
    typeLabel: string;
    type: string;
    balance: string;
    datesLabel: string;
    dates: string;
    reasonLabel: string;
    reason: string;
    submit: string;
    pendingTitle: string;
    pendingBody: string;
  };
  manager: {
    branch: string;
    date: string;
    stats: Array<{ value: string; label: string; tone: MockTone }>;
    inboxTitle: string;
    items: Array<{
      initials: string;
      name: string;
      type: string;
      detail: string;
      selfie?: boolean;
    }>;
    selfie: string;
    approve: string;
    reject: string;
  };
}

/** Text for the illustrated app screens (HTML recreations of the real employee app and HR portal). */
export const mockupCopy: Record<Locale, MockupCopy> = {
  en: {
    today: {
      portal: "Employee Portal",
      greeting: "Good morning",
      date: "Mon, Dec 14, 2026",
      time: "07:52",
      shiftLabel: "Today's shift",
      shiftValue: "Morning · 08:00–17:00",
      clockIn: "Clock in",
      clockOut: "Clock out",
      notYet: "Not yet",
      inRadius: "Inside radius · Jakarta HQ (24 m)",
      button: "Clock in",
      correction: "Request correction",
      roster: "My roster",
      privacy: "Your location is read only when you tap the button.",
    },
    history: {
      title: "Attendance",
      month: "December 2026",
      rows: [
        {
          date: "Mon, Dec 14",
          shift: "Morning",
          time: "07:52 – --:--",
          status: "Present",
          tone: "success",
        },
        {
          date: "Sun, Dec 13",
          shift: "",
          time: "--:-- – --:--",
          status: "Day off",
          tone: "neutral",
        },
        {
          date: "Sat, Dec 12",
          shift: "Morning",
          time: "08:09 – 17:02",
          status: "Late",
          tone: "warning",
        },
        {
          date: "Fri, Dec 11",
          shift: "Client visit",
          time: "08:31 – 17:20",
          status: "Outside radius · approved",
          tone: "info",
        },
      ],
    },
    leave: {
      title: "Request leave",
      typeLabel: "Leave type",
      type: "Annual leave",
      balance: "Balance: 9 days",
      datesLabel: "Dates",
      dates: "Dec 22 – Dec 24 · 3 days",
      reasonLabel: "Reason",
      reason: "Family event in Bandung",
      submit: "Send request",
      pendingTitle: "Waiting for approval",
      pendingBody: "Budi S. will be notified",
    },
    manager: {
      branch: "Today · Kemang branch",
      date: "Mon, Dec 14",
      stats: [
        { value: "18/21", label: "Present", tone: "success" },
        { value: "2", label: "Late", tone: "warning" },
        { value: "1", label: "On leave", tone: "info" },
        { value: "3", label: "Pending approval", tone: "neutral" },
      ],
      inboxTitle: "Approval inbox",
      items: [
        {
          initials: "RP",
          name: "Rizky P.",
          type: "Clock in outside radius",
          detail: "210 m from branch · reason: client visit",
          selfie: true,
        },
        { initials: "DR", name: "Dewi R.", type: "Annual leave", detail: "Dec 22–24 · 3 days" },
        { initials: "AP", name: "Andi P.", type: "Overtime", detail: "Sat · 2 h · stock count" },
      ],
      selfie: "Selfie",
      approve: "Approve",
      reject: "Reject",
    },
  },
  id: {
    today: {
      portal: "Portal Karyawan",
      greeting: "Selamat pagi",
      date: "Sen, 14 Des 2026",
      time: "07:52",
      shiftLabel: "Shift hari ini",
      shiftValue: "Pagi · 08:00–17:00",
      clockIn: "Absen masuk",
      clockOut: "Absen pulang",
      notYet: "Belum",
      inRadius: "Di dalam radius · Jakarta HQ (24 m)",
      button: "Absen masuk",
      correction: "Ajukan koreksi",
      roster: "Jadwal saya",
      privacy: "Lokasi hanya dibaca saat Anda menekan tombol.",
    },
    history: {
      title: "Absensi",
      month: "Desember 2026",
      rows: [
        {
          date: "Sen, 14 Des",
          shift: "Pagi",
          time: "07:52 – --:--",
          status: "Hadir",
          tone: "success",
        },
        { date: "Min, 13 Des", shift: "", time: "--:-- – --:--", status: "Libur", tone: "neutral" },
        {
          date: "Sab, 12 Des",
          shift: "Pagi",
          time: "08:09 – 17:02",
          status: "Terlambat",
          tone: "warning",
        },
        {
          date: "Jum, 11 Des",
          shift: "Kunjungan klien",
          time: "08:31 – 17:20",
          status: "Luar radius · disetujui",
          tone: "info",
        },
      ],
    },
    leave: {
      title: "Ajukan cuti",
      typeLabel: "Jenis cuti",
      type: "Cuti tahunan",
      balance: "Sisa: 9 hari",
      datesLabel: "Tanggal",
      dates: "22 – 24 Des · 3 hari",
      reasonLabel: "Alasan",
      reason: "Acara keluarga di Bandung",
      submit: "Kirim pengajuan",
      pendingTitle: "Menunggu persetujuan",
      pendingBody: "Budi S. akan menerima notifikasi",
    },
    manager: {
      branch: "Hari ini · Cabang Kemang",
      date: "Sen, 14 Des",
      stats: [
        { value: "18/21", label: "Hadir", tone: "success" },
        { value: "2", label: "Terlambat", tone: "warning" },
        { value: "1", label: "Cuti", tone: "info" },
        { value: "3", label: "Menunggu approval", tone: "neutral" },
      ],
      inboxTitle: "Kotak approval",
      items: [
        {
          initials: "RP",
          name: "Rizky P.",
          type: "Absen di luar radius",
          detail: "210 m dari cabang · alasan: kunjungan klien",
          selfie: true,
        },
        { initials: "DR", name: "Dewi R.", type: "Cuti tahunan", detail: "22–24 Des · 3 hari" },
        { initials: "AP", name: "Andi P.", type: "Lembur", detail: "Sab · 2 jam · stock opname" },
      ],
      selfie: "Selfie",
      approve: "Setujui",
      reject: "Tolak",
    },
  },
};

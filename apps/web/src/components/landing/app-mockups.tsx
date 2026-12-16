"use client";

import type * as React from "react";
import {
  CalendarDaysIcon,
  CalendarPlusIcon,
  CameraIcon,
  ChevronRightIcon,
  ClockIcon,
  FilePenLineIcon,
  LogInIcon,
  LogOutIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { useI18n } from "@hr/core/i18n";
import { cn } from "@hr/ui/lib/utils";
import { type MockTone, mockupCopy } from "@/lib/mockup-copy";

/*
 * HTML recreations of the employee app and HR portal screens, so the illustrations follow the
 * page language. The app UI itself is always light, like the real app, so colours are fixed here.
 */

const TONE_CHIP: Record<MockTone, string> = {
  success: "bg-emerald-100 text-emerald-700",
  warning: "bg-amber-100 text-amber-800",
  info: "bg-blue-100 text-blue-700",
  neutral: "bg-slate-100 text-slate-600",
};

interface PhoneFrameProps {
  children: React.ReactNode;
  className?: string;
}

/** Device bezel around one app screen. */
export function PhoneFrame({ children, className }: PhoneFrameProps) {
  return (
    <div
      className={cn(
        "rounded-[1.75rem] border border-white/20 bg-slate-900/80 p-2 shadow-2xl",
        className,
      )}
    >
      <div className="overflow-hidden rounded-[1.25rem] bg-slate-50 text-slate-900">{children}</div>
    </div>
  );
}

function StatusBar({ dark }: { dark?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between px-4 pt-2 text-[10px] font-medium",
        dark ? "text-white" : "text-slate-700",
      )}
    >
      <span>07:52</span>
      <span className="flex items-center gap-1">
        <span className="size-1.5 rounded-full bg-current" />
        <span className="size-1.5 rounded-full bg-current" />
        <span className="h-2 w-3 rounded-[2px] bg-current" />
      </span>
    </div>
  );
}

/** "Today" screen with the big clock-in button (hero and employee tab). */
export function TodayScreen() {
  const { locale } = useI18n();
  const t = mockupCopy[locale].today;

  return (
    <div className="text-left">
      <div className="bg-gradient-to-br from-indigo-950 via-blue-900 to-indigo-700 pb-16">
        <StatusBar dark />
        <div className="flex items-center justify-between px-4 pt-3">
          <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[10px] font-medium text-white">
            {t.portal}
          </span>
        </div>
        <div className="flex items-end justify-between px-4 pt-3">
          <div>
            <p className="text-base font-semibold text-white">{t.greeting}</p>
            <p className="text-[11px] text-blue-100/80">{t.date}</p>
          </div>
          <p className="text-2xl font-bold text-white tabular-nums">{t.time}</p>
        </div>
      </div>

      <div className="relative -mt-12 px-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-blue-50 text-blue-700">
              <ClockIcon aria-hidden className="size-4" />
            </span>
            <div>
              <p className="text-[10px] text-slate-500">{t.shiftLabel}</p>
              <p className="text-xs font-semibold">{t.shiftValue}</p>
            </div>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {[
              { icon: LogInIcon, label: t.clockIn },
              { icon: LogOutIcon, label: t.clockOut },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-slate-200 bg-slate-50 p-2">
                <p className="flex items-center gap-1 text-[10px] text-slate-500">
                  <item.icon aria-hidden className="size-3" />
                  {item.label}
                </p>
                <p className="text-sm font-bold text-slate-500">{t.notYet}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center px-3 py-5">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-medium text-emerald-700">
          <MapPinIcon aria-hidden className="size-3" />
          {t.inRadius}
        </span>
        <div className="mt-4 rounded-full bg-blue-200/60 p-2">
          <div className="grid size-28 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg">
            <div className="flex flex-col items-center gap-1">
              <LogInIcon aria-hidden className="size-6" />
              <span className="text-xs font-semibold">{t.button}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 px-3">
        {[
          { icon: FilePenLineIcon, label: t.correction },
          { icon: CalendarDaysIcon, label: t.roster },
        ].map((item) => (
          <div
            key={item.label}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">
              <item.icon aria-hidden className="size-3.5" />
            </span>
            <span className="text-[11px] leading-tight font-semibold">{item.label}</span>
            <ChevronRightIcon aria-hidden className="ml-auto size-3 text-slate-400" />
          </div>
        ))}
      </div>

      <p className="flex items-center justify-center gap-1 px-3 py-4 text-[10px] text-slate-500">
        <ShieldCheckIcon aria-hidden className="size-3 shrink-0 text-blue-600" />
        {t.privacy}
      </p>
    </div>
  );
}

function HistoryScreen() {
  const { locale } = useI18n();
  const t = mockupCopy[locale].history;

  return (
    <div className="pb-4 text-left">
      <StatusBar />
      <p className="px-4 pt-3 text-sm font-semibold">{t.title}</p>
      <p className="px-4 pt-1 text-center text-[11px] font-medium text-slate-600">{t.month}</p>
      <div className="space-y-2 px-3 pt-3">
        {t.rows.map((row) => (
          <div key={row.date} className="rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-semibold">{row.date}</p>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[9px] font-medium",
                  TONE_CHIP[row.tone],
                )}
              >
                {row.status}
              </span>
            </div>
            {row.shift ? <p className="text-[10px] text-slate-500">{row.shift}</p> : null}
            <p className="mt-1 text-xs font-semibold text-slate-700 tabular-nums">{row.time}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function LeaveScreen() {
  const { locale } = useI18n();
  const t = mockupCopy[locale].leave;
  const fields = [
    { label: t.typeLabel, value: t.type, hint: t.balance },
    { label: t.datesLabel, value: t.dates },
    { label: t.reasonLabel, value: t.reason },
  ];

  return (
    <div className="pb-4 text-left">
      <StatusBar />
      <p className="flex items-center gap-1.5 px-4 pt-3 text-sm font-semibold">
        <CalendarPlusIcon aria-hidden className="size-4 text-blue-700" />
        {t.title}
      </p>
      <div className="space-y-2 px-3 pt-3">
        {fields.map((f) => (
          <div key={f.label} className="rounded-xl border border-slate-200 bg-white p-2.5">
            <p className="text-[10px] text-slate-500">{f.label}</p>
            <p className="text-xs font-semibold">{f.value}</p>
            {f.hint ? <p className="text-[10px] text-emerald-700">{f.hint}</p> : null}
          </div>
        ))}
        <div className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-2.5 text-center text-xs font-semibold text-white">
          {t.submit}
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5">
          <p className="text-[11px] font-semibold text-amber-800">{t.pendingTitle}</p>
          <p className="text-[10px] text-amber-700">{t.pendingBody}</p>
        </div>
      </div>
    </div>
  );
}

/** Three employee-app screens side by side (employee portal tab). */
export function EmployeeAppShowcase({ label }: { label: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="flex items-center justify-center gap-3 overflow-hidden bg-gradient-to-b from-slate-100 to-slate-200 px-3 py-6"
    >
      <PhoneFrame className="hidden w-40 shrink-0 sm:block">
        <HistoryScreen />
      </PhoneFrame>
      <PhoneFrame className="w-56 shrink-0 sm:w-52">
        <TodayScreen />
      </PhoneFrame>
      <PhoneFrame className="hidden w-40 shrink-0 md:block">
        <LeaveScreen />
      </PhoneFrame>
    </div>
  );
}

/** Manager view: today's branch numbers + approval inbox (manager tab). */
export function ManagerViewMockup({ label }: { label: string }) {
  const { locale } = useI18n();
  const t = mockupCopy[locale].manager;

  return (
    <div role="img" aria-label={label} className="bg-slate-50 p-4 text-left text-slate-900 sm:p-5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-semibold">{t.branch}</p>
        <p className="text-xs text-slate-500">{t.date}</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {t.stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-3">
            <p className="text-xl font-bold tabular-nums">{s.value}</p>
            <span
              className={cn(
                "mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium",
                TONE_CHIP[s.tone],
              )}
            >
              {s.label}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-5 text-sm font-semibold">{t.inboxTitle}</p>
      <div className="mt-2 space-y-2">
        {t.items.map((item) => (
          <div
            key={item.name}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {item.selfie ? (
                <span className="relative grid size-11 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-amber-200 to-rose-200 text-xs font-semibold text-slate-700">
                  {item.initials}
                  <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-white text-slate-600 shadow">
                    <CameraIcon aria-hidden className="size-3" />
                  </span>
                </span>
              ) : (
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                  {item.initials}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {item.name} <span className="font-normal text-slate-500">· {item.type}</span>
                </p>
                <p className="truncate text-xs text-slate-500">
                  {item.selfie ? `${t.selfie} · ` : ""}
                  {item.detail}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <span className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600">
                {t.reject}
              </span>
              <span className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white">
                {t.approve}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

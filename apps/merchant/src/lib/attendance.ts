import type { MessageKey } from "@hr/core/i18n";

/** Event flags set by the backend (module/attendance/attendance.go). */
export const EVENT_FLAGS = [
  "out_of_range",
  "no_work_location",
  "low_accuracy",
  "mock_location",
  "offline",
  "outside_schedule",
] as const;
export type EventFlag = (typeof EVENT_FLAGS)[number];

export function flagLabelKey(flag: string): MessageKey | null {
  return (EVENT_FLAGS as readonly string[]).includes(flag)
    ? (`flag.${flag as EventFlag}` as MessageKey)
    : null;
}

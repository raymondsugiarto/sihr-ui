"use client";

import type {
  AssignmentStatus,
  CorrectionStatus,
  DayStatus,
  EmployeeStatus,
  EventStatus,
  LeaveRequestStatus,
  OvertimeSource,
  TenantStatus,
  UserStatus,
} from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Badge } from "@hr/ui/components/badge";

type Tone = "success" | "warning" | "info" | "destructive" | "secondary" | "outline";

const USER_TONE: Record<UserStatus, Tone> = {
  active: "success",
  invited: "info",
  disabled: "secondary",
};
const EMPLOYEE_TONE: Record<EmployeeStatus, Tone> = {
  active: "success",
  inactive: "secondary",
  terminated: "destructive",
};
const EVENT_TONE: Record<EventStatus, Tone> = {
  approved: "success",
  pending: "warning",
  rejected: "destructive",
};
const CORRECTION_TONE: Record<CorrectionStatus, Tone> = {
  approved: "success",
  pending: "warning",
  rejected: "destructive",
  cancelled: "secondary",
};
const LEAVE_STATUS_TONE: Record<LeaveRequestStatus, Tone> = {
  pending: "warning",
  approved: "success",
  rejected: "destructive",
  cancelled: "secondary",
};
const DAY_TONE: Record<DayStatus, Tone> = {
  present: "success",
  absent: "destructive",
  pending_approval: "warning",
  scheduled: "info",
  day_off: "secondary",
  holiday: "secondary",
  on_leave: "info",
  no_schedule: "outline",
};
const TENANT_TONE: Record<TenantStatus, Tone> = {
  trial: "info",
  active: "success",
  suspended: "warning",
  terminated: "destructive",
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const t = useT();
  return <Badge variant={USER_TONE[status]}>{t(`userStatus.${status}`)}</Badge>;
}

export function EmployeeStatusBadge({ status }: { status: EmployeeStatus }) {
  const t = useT();
  return <Badge variant={EMPLOYEE_TONE[status]}>{t(`employeeStatus.${status}`)}</Badge>;
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const t = useT();
  return <Badge variant={EVENT_TONE[status]}>{t(`eventStatus.${status}`)}</Badge>;
}

export function CorrectionStatusBadge({ status }: { status: CorrectionStatus }) {
  const t = useT();
  return <Badge variant={CORRECTION_TONE[status]}>{t(`correctionStatus.${status}`)}</Badge>;
}

export function DayStatusBadge({ status }: { status: DayStatus }) {
  const t = useT();
  return <Badge variant={DAY_TONE[status]}>{t(`dayStatus.${status}`)}</Badge>;
}

export function AssignmentStatusBadge({ status }: { status: AssignmentStatus }) {
  const t = useT();
  return (
    <Badge variant={status === "published" ? "success" : "outline"}>
      {t(`assignmentStatus.${status}`)}
    </Badge>
  );
}

export function TenantStatusBadge({ status }: { status: TenantStatus }) {
  const t = useT();
  return <Badge variant={TENANT_TONE[status]}>{t(`tenantStatus.${status}`)}</Badge>;
}

export function LeaveStatusBadge({ status }: { status: LeaveRequestStatus }) {
  const t = useT();
  return <Badge variant={LEAVE_STATUS_TONE[status]}>{t(`leaveStatus.${status}`)}</Badge>;
}

export function OvertimeStatusBadge({ status }: { status: LeaveRequestStatus }) {
  const t = useT();
  return <Badge variant={LEAVE_STATUS_TONE[status]}>{t(`overtimeStatus.${status}`)}</Badge>;
}

export function OvertimeSourceBadge({ source }: { source: OvertimeSource }) {
  const t = useT();
  return (
    <Badge variant={source === "claim" ? "info" : "outline"}>{t(`overtimeSource.${source}`)}</Badge>
  );
}

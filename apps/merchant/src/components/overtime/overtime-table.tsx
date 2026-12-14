"use client";

import { CheckIcon, EyeIcon, XIcon } from "lucide-react";
import type { OvertimeRequestOutput } from "@hr/api/merchant";
import { useT } from "@hr/core/i18n";
import { Button } from "@hr/ui/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@hr/ui/components/table";
import { EmployeeCell } from "@/components/leave/leave-parts";
import { OvertimeSourceBadge, OvertimeStatusBadge } from "@/components/status-badges";
import { useFormat } from "@/components/tenant-provider";
import { OvertimeMinutes, OvertimeWhen } from "./overtime-parts";

interface OvertimeTableProps {
  items: OvertimeRequestOutput[];
  onView: (r: OvertimeRequestOutput) => void;
  /** Inbox mode: quick approve / reject buttons (shown when the backend says canDecide). */
  onDecide?: (mode: "approve" | "reject", r: OvertimeRequestOutput) => void;
}

/** Overtime rows shared by the inbox and the all-requests list. */
export function OvertimeTable({ items, onView, onDecide }: OvertimeTableProps) {
  const t = useT();
  const fmt = useFormat();
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("overtime.employee")}</TableHead>
          <TableHead>{t("overtime.workDate")}</TableHead>
          <TableHead>{t("overtime.source")}</TableHead>
          <TableHead>{t("overtime.requested")}</TableHead>
          <TableHead>{onDecide ? t("overtime.reason") : t("common.status")}</TableHead>
          <TableHead>{t("attendance.time", { zone: fmt.zone })}</TableHead>
          <TableHead className="text-right">
            <span className={onDecide ? undefined : "sr-only"}>{t("common.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((r) => (
          <TableRow key={r.id} className="align-top">
            <TableCell>
              <EmployeeCell name={r.employeeName} number={r.employeeNumber} />
            </TableCell>
            <TableCell>
              <OvertimeWhen request={r} />
            </TableCell>
            <TableCell>
              <OvertimeSourceBadge source={r.source} />
            </TableCell>
            <TableCell>
              <OvertimeMinutes request={r} />
            </TableCell>
            <TableCell className="max-w-xs whitespace-normal">
              {onDecide ? (
                <span className="line-clamp-2">{r.reason || "—"}</span>
              ) : (
                <OvertimeStatusBadge status={r.status} />
              )}
            </TableCell>
            <TableCell className="tabular-nums">{fmt.dateTime(r.createdAt)}</TableCell>
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("overtime.view", { name: r.employeeName })}
                  onClick={() => onView(r)}
                >
                  <EyeIcon aria-hidden />
                </Button>
                {onDecide && r.canDecide ? (
                  <>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={t("overtime.approve")}
                      onClick={() => onDecide("approve", r)}
                    >
                      <CheckIcon aria-hidden />
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      aria-label={t("overtime.reject")}
                      onClick={() => onDecide("reject", r)}
                    >
                      <XIcon aria-hidden />
                    </Button>
                  </>
                ) : null}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

import type { Metadata } from "next";
import { AttendanceReportView } from "./attendance-report-view";

export const metadata: Metadata = { title: "Attendance summary" };

export default function Page() {
  return <AttendanceReportView />;
}

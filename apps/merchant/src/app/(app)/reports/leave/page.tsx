import type { Metadata } from "next";
import { LeaveReportView } from "./leave-report-view";

export const metadata: Metadata = { title: "Leave summary" };

export default function Page() {
  return <LeaveReportView />;
}

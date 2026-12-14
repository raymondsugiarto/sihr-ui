import type { Metadata } from "next";
import { HeadcountReportView } from "./headcount-report-view";

export const metadata: Metadata = { title: "Headcount" };

export default function Page() {
  return <HeadcountReportView />;
}

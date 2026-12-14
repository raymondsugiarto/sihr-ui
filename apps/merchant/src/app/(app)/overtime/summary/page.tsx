import type { Metadata } from "next";
import { OvertimeSummaryView } from "./overtime-summary-view";

export const metadata: Metadata = { title: "Overtime summary" };

export default function Page() {
  return <OvertimeSummaryView />;
}

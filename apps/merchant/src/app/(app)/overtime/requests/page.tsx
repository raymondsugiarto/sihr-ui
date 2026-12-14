import type { Metadata } from "next";
import { OvertimeRequestsView } from "./overtime-requests-view";

export const metadata: Metadata = { title: "Overtime requests" };

export default function Page() {
  return <OvertimeRequestsView />;
}

import type { Metadata } from "next";
import { LeaveRequestsView } from "./leave-requests-view";

export const metadata: Metadata = { title: "Leave requests" };

export default function Page() {
  return <LeaveRequestsView />;
}

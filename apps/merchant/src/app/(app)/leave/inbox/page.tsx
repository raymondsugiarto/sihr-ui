import type { Metadata } from "next";
import { LeaveInboxView } from "./leave-inbox-view";

export const metadata: Metadata = { title: "Leave inbox" };

export default function Page() {
  return <LeaveInboxView />;
}

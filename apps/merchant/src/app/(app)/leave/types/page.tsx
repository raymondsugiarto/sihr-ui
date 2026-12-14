import type { Metadata } from "next";
import { LeaveTypesView } from "./leave-types-view";

export const metadata: Metadata = { title: "Leave types" };

export default function Page() {
  return <LeaveTypesView />;
}

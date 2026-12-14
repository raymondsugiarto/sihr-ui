import type { Metadata } from "next";
import { OvertimeInboxView } from "./overtime-inbox-view";

export const metadata: Metadata = { title: "Overtime inbox" };

export default function Page() {
  return <OvertimeInboxView />;
}

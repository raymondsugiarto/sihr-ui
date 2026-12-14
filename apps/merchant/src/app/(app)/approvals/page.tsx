import type { Metadata } from "next";
import { UnifiedInboxView } from "./unified-inbox-view";

export const metadata: Metadata = { title: "Approvals" };

export default function Page() {
  return <UnifiedInboxView />;
}

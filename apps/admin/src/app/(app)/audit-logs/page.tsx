import type { Metadata } from "next";
import { PlatformAuditView } from "./audit-logs-view";

export const metadata: Metadata = { title: "Audit log" };

export default function Page() {
  return <PlatformAuditView />;
}

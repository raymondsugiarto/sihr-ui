import type { Metadata } from "next";
import { AuditLogsView } from "./audit-logs-view";

export const metadata: Metadata = { title: "Audit log" };

export default function Page() {
  return <AuditLogsView />;
}

import type { Metadata } from "next";
import { TenantDetailView } from "./tenant-detail-view";

export const metadata: Metadata = { title: "Tenant" };

export default function Page() {
  return <TenantDetailView />;
}

import type { Metadata } from "next";
import { BillingOverviewView } from "./billing-overview-view";

export const metadata: Metadata = { title: "Billing" };

export default function Page() {
  return <BillingOverviewView />;
}

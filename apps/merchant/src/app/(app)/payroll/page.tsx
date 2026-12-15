import type { Metadata } from "next";
import { PayrollHubView } from "./payroll-hub-view";

export const metadata: Metadata = { title: "Payroll" };

export default function Page() {
  return <PayrollHubView />;
}

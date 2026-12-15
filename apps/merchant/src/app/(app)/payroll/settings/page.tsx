import type { Metadata } from "next";
import { PayrollSettingsView } from "./payroll-settings-view";

export const metadata: Metadata = { title: "Payroll settings" };

export default function Page() {
  return <PayrollSettingsView />;
}

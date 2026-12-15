import type { Metadata } from "next";
import { StatutoryView } from "./statutory-view";

export const metadata: Metadata = { title: "Statutory payroll" };

export default function Page() {
  return <StatutoryView />;
}

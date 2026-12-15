import type { Metadata } from "next";
import { SalaryDetailView } from "./salary-detail-view";

export const metadata: Metadata = { title: "Employee salary" };

export default function Page() {
  return <SalaryDetailView />;
}

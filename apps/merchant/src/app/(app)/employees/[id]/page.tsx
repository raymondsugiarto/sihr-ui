import type { Metadata } from "next";
import { EmployeeDetailView } from "./employee-detail-view";

export const metadata: Metadata = { title: "Employee" };

export default function Page() {
  return <EmployeeDetailView />;
}

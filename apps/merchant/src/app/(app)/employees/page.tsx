import type { Metadata } from "next";
import { EmployeesView } from "./employees-view";

export const metadata: Metadata = { title: "Employees" };

export default function Page() {
  return <EmployeesView />;
}

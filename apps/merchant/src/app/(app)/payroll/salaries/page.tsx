import type { Metadata } from "next";
import { SalariesView } from "./salaries-view";

export const metadata: Metadata = { title: "Employee salaries" };

export default function Page() {
  return <SalariesView />;
}

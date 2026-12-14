import type { Metadata } from "next";
import { MonthlyView } from "./monthly-view";

export const metadata: Metadata = { title: "Monthly attendance" };

export default function Page() {
  return <MonthlyView />;
}

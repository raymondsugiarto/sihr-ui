import type { Metadata } from "next";
import { NewEmployeeView } from "./new-employee-view";

export const metadata: Metadata = { title: "New employee" };

export default function Page() {
  return <NewEmployeeView />;
}

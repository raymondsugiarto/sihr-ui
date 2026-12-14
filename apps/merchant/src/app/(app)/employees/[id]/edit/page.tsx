import type { Metadata } from "next";
import { EditEmployeeView } from "./edit-employee-view";

export const metadata: Metadata = { title: "Edit employee" };

export default function Page() {
  return <EditEmployeeView />;
}

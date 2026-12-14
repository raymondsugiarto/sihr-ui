import type { Metadata } from "next";
import { CodeNameView } from "@/components/master-data/code-name-view";

export const metadata: Metadata = { title: "Departments" };

export default function Page() {
  return <CodeNameView kind="department" />;
}

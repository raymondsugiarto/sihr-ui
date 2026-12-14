import type { Metadata } from "next";
import { OvertimeRulesView } from "./overtime-rules-view";

export const metadata: Metadata = { title: "Overtime rules" };

export default function Page() {
  return <OvertimeRulesView />;
}

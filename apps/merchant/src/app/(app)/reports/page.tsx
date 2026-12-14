import type { Metadata } from "next";
import { ReportsHubView } from "./reports-hub-view";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return <ReportsHubView />;
}

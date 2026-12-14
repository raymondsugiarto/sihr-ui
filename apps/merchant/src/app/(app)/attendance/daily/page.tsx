import type { Metadata } from "next";
import { DailyView } from "./daily-view";

export const metadata: Metadata = { title: "Daily attendance" };

export default function Page() {
  return <DailyView />;
}

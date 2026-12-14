import type { Metadata } from "next";
import { LeaveCalendarView } from "./leave-calendar-view";

export const metadata: Metadata = { title: "Leave calendar" };

export default function Page() {
  return <LeaveCalendarView />;
}

import type { Metadata } from "next";
import { EventDetailView } from "./event-detail-view";

export const metadata: Metadata = { title: "Attendance event" };

export default function Page() {
  return <EventDetailView />;
}

import type { Metadata } from "next";
import { HolidaysView } from "./holidays-view";

export const metadata: Metadata = { title: "Public holidays" };

export default function Page() {
  return <HolidaysView />;
}

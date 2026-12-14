import type { Metadata } from "next";
import { WorkLocationsView } from "./work-locations-view";

export const metadata: Metadata = { title: "Work locations" };

export default function Page() {
  return <WorkLocationsView />;
}

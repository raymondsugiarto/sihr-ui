import type { Metadata } from "next";
import { RosterPlannerView } from "./roster-view";

export const metadata: Metadata = { title: "Roster" };

export default function Page() {
  return <RosterPlannerView />;
}

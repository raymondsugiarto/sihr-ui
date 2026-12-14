import type { Metadata } from "next";
import { TeamRosterView } from "./team-roster-view";

export const metadata: Metadata = { title: "Team roster" };

export default function Page() {
  return <TeamRosterView />;
}

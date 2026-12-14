import type { Metadata } from "next";
import { TemplatesView } from "./templates-view";

export const metadata: Metadata = { title: "Roster templates" };

export default function Page() {
  return <TemplatesView />;
}

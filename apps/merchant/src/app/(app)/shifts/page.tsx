import type { Metadata } from "next";
import { ShiftsView } from "./shifts-view";

export const metadata: Metadata = { title: "Shifts" };

export default function Page() {
  return <ShiftsView />;
}

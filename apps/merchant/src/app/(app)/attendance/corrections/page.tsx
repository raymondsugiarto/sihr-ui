import type { Metadata } from "next";
import { CorrectionsView } from "./corrections-view";

export const metadata: Metadata = { title: "Corrections" };

export default function Page() {
  return <CorrectionsView />;
}

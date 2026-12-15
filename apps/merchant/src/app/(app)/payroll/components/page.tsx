import type { Metadata } from "next";
import { ComponentsView } from "./components-view";

export const metadata: Metadata = { title: "Pay components" };

export default function Page() {
  return <ComponentsView />;
}

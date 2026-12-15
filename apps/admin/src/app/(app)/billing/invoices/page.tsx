import type { Metadata } from "next";
import { InvoicesView } from "./invoices-view";

export const metadata: Metadata = { title: "Invoices" };

export default function Page() {
  return <InvoicesView />;
}

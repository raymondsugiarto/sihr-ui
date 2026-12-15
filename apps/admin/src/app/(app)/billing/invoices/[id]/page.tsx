import type { Metadata } from "next";
import { InvoiceDetailView } from "./invoice-detail-view";

export const metadata: Metadata = { title: "Invoice" };

export default function Page() {
  return <InvoiceDetailView />;
}

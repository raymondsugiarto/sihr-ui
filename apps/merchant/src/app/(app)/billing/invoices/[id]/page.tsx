import type { Metadata } from "next";
import { MyInvoiceView } from "./my-invoice-view";

export const metadata: Metadata = { title: "Invoice" };

export default function Page() {
  return <MyInvoiceView />;
}

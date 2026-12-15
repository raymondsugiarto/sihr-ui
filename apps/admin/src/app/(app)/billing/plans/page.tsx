import type { Metadata } from "next";
import { PriceBookView } from "./price-book-view";

export const metadata: Metadata = { title: "Price book" };

export default function Page() {
  return <PriceBookView />;
}

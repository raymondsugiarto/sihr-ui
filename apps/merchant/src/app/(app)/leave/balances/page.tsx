import type { Metadata } from "next";
import { BalancesView } from "./balances-view";

export const metadata: Metadata = { title: "Leave balances" };

export default function Page() {
  return <BalancesView />;
}

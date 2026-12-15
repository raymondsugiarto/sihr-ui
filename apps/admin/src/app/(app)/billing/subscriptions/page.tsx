import type { Metadata } from "next";
import { SubscriptionsView } from "./subscriptions-view";

export const metadata: Metadata = { title: "Subscriptions" };

export default function Page() {
  return <SubscriptionsView />;
}

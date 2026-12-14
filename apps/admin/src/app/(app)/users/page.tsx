import type { Metadata } from "next";
import { PlatformUsersView } from "./users-view";

export const metadata: Metadata = { title: "Platform users" };

export default function Page() {
  return <PlatformUsersView />;
}

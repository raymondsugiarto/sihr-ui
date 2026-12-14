import type { Metadata } from "next";
import { CompanyView } from "./company-view";

export const metadata: Metadata = { title: "Company profile" };

export default function Page() {
  return <CompanyView />;
}

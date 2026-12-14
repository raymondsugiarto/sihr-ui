import type { Metadata } from "next";
import { SignupView } from "./signup-view";

export const metadata: Metadata = { title: "Create company account" };

export default function SignupPage() {
  return <SignupView />;
}

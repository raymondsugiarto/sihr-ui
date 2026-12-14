import { PublicOnly } from "@/components/public-only";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <PublicOnly>{children}</PublicOnly>;
}

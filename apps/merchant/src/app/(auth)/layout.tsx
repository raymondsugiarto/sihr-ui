import { PublicOnly } from "@/components/public-only";

export default function AuthPagesLayout({ children }: { children: React.ReactNode }) {
  return <PublicOnly>{children}</PublicOnly>;
}

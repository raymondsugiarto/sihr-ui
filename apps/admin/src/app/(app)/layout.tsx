import { PortalGuard } from "@/components/portal-guard";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <PortalGuard>{children}</PortalGuard>;
}

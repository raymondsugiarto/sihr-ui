import {
  BuildingIcon,
  LayersIcon,
  ReceiptTextIcon,
  RepeatIcon,
  ScrollTextIcon,
  SettingsIcon,
  ShieldIcon,
  TagsIcon,
  WalletIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { PlatformRole } from "@hr/api/platform";
import type { MessageKey } from "@hr/core/i18n";
import { hasPermission, type Permission } from "./permissions";

export interface NavGroup {
  labelKey: MessageKey;
  items: Array<{ href: string; labelKey: MessageKey; icon: LucideIcon; permission: Permission }>;
}

export const NAV: NavGroup[] = [
  {
    labelKey: "admin.nav.group.platform",
    items: [
      {
        href: "/tenants",
        labelKey: "admin.nav.tenants",
        icon: BuildingIcon,
        permission: "tenant.read",
      },
      { href: "/plans", labelKey: "admin.nav.plans", icon: LayersIcon, permission: "plan.read" },
    ],
  },
  {
    labelKey: "admin.nav.group.billing",
    items: [
      {
        href: "/billing",
        labelKey: "admin.nav.billingOverview",
        icon: WalletIcon,
        permission: "billing.read",
      },
      {
        href: "/billing/invoices",
        labelKey: "admin.nav.invoices",
        icon: ReceiptTextIcon,
        permission: "billing.read",
      },
      {
        href: "/billing/plans",
        labelKey: "admin.nav.priceBook",
        icon: TagsIcon,
        permission: "billing.read",
      },
      {
        href: "/billing/subscriptions",
        labelKey: "admin.nav.subscriptions",
        icon: RepeatIcon,
        permission: "billing.read",
      },
      {
        href: "/billing/settings",
        labelKey: "admin.nav.billingSettings",
        icon: SettingsIcon,
        permission: "billing.read",
      },
    ],
  },
  {
    labelKey: "admin.nav.group.administration",
    items: [
      {
        href: "/users",
        labelKey: "admin.nav.users",
        icon: ShieldIcon,
        permission: "platformUser.manage",
      },
      {
        href: "/audit-logs",
        labelKey: "admin.nav.audit",
        icon: ScrollTextIcon,
        permission: "audit.read",
      },
    ],
  },
];

export function navForRole(role: PlatformRole): NavGroup[] {
  return NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => hasPermission(role, i.permission)),
  })).filter((g) => g.items.length > 0);
}

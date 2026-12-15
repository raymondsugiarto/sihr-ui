import { describe, expect, it } from "vitest";
import type { PlatformRole } from "@hr/api/platform";
import { navForRole } from "./nav";
import { hasPermission, isPlatformRole } from "./permissions";
import { canAccessPath, safeNextPath } from "./routes";

describe("SaaS Admin route guards", () => {
  const cases: Array<[string, Record<PlatformRole, boolean>]> = [
    ["/tenants", { super_admin: true, support: true, finance: true }],
    ["/tenants/abc", { super_admin: true, support: true, finance: true }],
    ["/plans", { super_admin: true, support: true, finance: true }],
    ["/users", { super_admin: true, support: false, finance: false }],
    ["/audit-logs", { super_admin: true, support: false, finance: false }],
    ["/billing", { super_admin: true, support: false, finance: true }],
    ["/billing/invoices", { super_admin: true, support: false, finance: true }],
    ["/billing/invoices/abc", { super_admin: true, support: false, finance: true }],
    ["/billing/plans", { super_admin: true, support: false, finance: true }],
    ["/billing/subscriptions", { super_admin: true, support: false, finance: true }],
    ["/billing/settings", { super_admin: true, support: false, finance: true }],
  ];
  for (const [path, expected] of cases) {
    it(`guards ${path}`, () => {
      for (const role of Object.keys(expected) as PlatformRole[]) {
        expect(canAccessPath(role, path), `${role} ${path}`).toBe(expected[role]);
      }
    });
  }

  it("never lets a tenant role in (portal separation)", () => {
    for (const tenantRole of ["tenant_admin", "hr", "manager", "employee"]) {
      expect(isPlatformRole(tenantRole)).toBe(false);
      expect(canAccessPath(tenantRole as PlatformRole, "/tenants")).toBe(false);
    }
  });

  it("matches backend action permissions", () => {
    expect(hasPermission("finance", "tenant.plan")).toBe(true);
    expect(hasPermission("finance", "tenant.status")).toBe(false);
    expect(hasPermission("support", "plan.write")).toBe(false);
    expect(hasPermission("finance", "plan.delete")).toBe(false);
    expect(hasPermission("super_admin", "plan.delete")).toBe(true);
  });

  it("splits billing permissions: finance writes, only super admin reverses payments", () => {
    expect(hasPermission("finance", "billing.read")).toBe(true);
    expect(hasPermission("finance", "billing.write")).toBe(true);
    expect(hasPermission("finance", "billing.reversePayment")).toBe(false);
    expect(hasPermission("super_admin", "billing.reversePayment")).toBe(true);
    expect(hasPermission("support", "billing.read")).toBe(false);
    expect(hasPermission("support", "billing.write")).toBe(false);
  });

  it("shows the Billing group to finance and super admin, never to support", () => {
    const hrefs = (r: PlatformRole) => navForRole(r).flatMap((g) => g.items.map((i) => i.href));
    const billing = [
      "/billing",
      "/billing/invoices",
      "/billing/plans",
      "/billing/subscriptions",
      "/billing/settings",
    ];
    expect(hrefs("support").some((h) => h.startsWith("/billing"))).toBe(false);
    for (const role of ["finance", "super_admin"] as const) {
      expect(hrefs(role)).toEqual(expect.arrayContaining(billing));
      for (const h of billing) expect(canAccessPath(role, h)).toBe(true);
    }
    expect(hrefs("finance")).not.toContain("/users");
  });

  it("hides administration from support and finance", () => {
    const hrefs = (r: PlatformRole) => navForRole(r).flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs("support")).toEqual(["/tenants", "/plans"]);
    expect(hrefs("super_admin")).toContain("/audit-logs");
  });

  it("sanitises redirects", () => {
    expect(safeNextPath("/plans")).toBe("/plans");
    expect(safeNextPath("//x")).toBe("/tenants");
    expect(safeNextPath(undefined)).toBe("/tenants");
  });
});

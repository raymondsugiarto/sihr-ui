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

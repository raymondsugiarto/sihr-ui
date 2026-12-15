import { describe, expect, it } from "vitest";
import type { TenantRole } from "@hr/api/merchant";
import { navForRole } from "./nav";
import { hasPermission } from "./permissions";
import {
  canAccessPath,
  isPublicPath,
  matchesPattern,
  requiredPermission,
  safeNextPath,
} from "./routes";

describe("route patterns", () => {
  it("matches whole segments and :params", () => {
    expect(matchesPattern("/employees", "/employees/123")).toBe(true);
    expect(matchesPattern("/employees/:id/edit", "/employees/123/edit")).toBe(true);
    expect(matchesPattern("/employees/:id/edit", "/employees/123")).toBe(false);
    expect(matchesPattern("/roster", "/rosterx")).toBe(false);
  });

  it("uses the most specific rule first", () => {
    expect(requiredPermission("/employees/new")).toBe("employee.write");
    expect(requiredPermission("/employees/abc")).toBe("employee.read");
    expect(requiredPermission("/roster/team")).toBe("roster.team");
    expect(requiredPermission("/roster")).toBe("roster.manage");
    expect(requiredPermission("/leave/types")).toBe("leave.types");
    expect(requiredPermission("/leave/inbox")).toBe("leave.review");
    expect(requiredPermission("/leave/requests")).toBe("leave.read");
    expect(requiredPermission("/overtime/inbox")).toBe("overtime.review");
    expect(requiredPermission("/overtime/rules")).toBe("overtime.read");
    expect(requiredPermission("/")).toBeNull();
  });
});

describe("route guards by role", () => {
  const cases: Array<[string, Record<TenantRole, boolean>]> = [
    ["/", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/employees", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/employees/new", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/employees/1/edit", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/employees/import", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/work-locations", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/attendance/approvals", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/attendance/daily", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/roster", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/roster/templates", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/roster/team", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/leave/inbox", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/leave/requests", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/leave/calendar", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/leave/balances", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/leave/types", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/overtime/inbox", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/overtime/requests", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/overtime/summary", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/overtime/rules", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/reports", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/reports/attendance", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/payroll", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/payroll/runs/r1", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/payroll/components", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/payroll/settings", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/payroll/salaries", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/payroll/salaries/e1", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/shifts", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/users", { tenant_admin: true, hr: false, manager: false, employee: false }],
    ["/settings", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/audit-logs", { tenant_admin: true, hr: true, manager: false, employee: false }],
    ["/company", { tenant_admin: true, hr: true, manager: true, employee: false }],
    ["/billing", { tenant_admin: true, hr: false, manager: false, employee: false }],
    ["/billing/invoices/inv1", { tenant_admin: true, hr: false, manager: false, employee: false }],
  ];
  for (const [path, expected] of cases) {
    it(`guards ${path}`, () => {
      for (const role of Object.keys(expected) as TenantRole[]) {
        expect(canAccessPath(role, path), `${role} ${path}`).toBe(expected[role]);
      }
    });
  }

  it("denies an unknown/absent role", () => {
    expect(canAccessPath(null, "/")).toBe(false);
  });

  it("splits payroll permissions: HR manages, only the admin approves", () => {
    expect(hasPermission("hr", "payroll.read")).toBe(true);
    expect(hasPermission("hr", "payroll.manage")).toBe(true);
    expect(hasPermission("hr", "payroll.approve")).toBe(false);
    expect(hasPermission("tenant_admin", "payroll.approve")).toBe(true);
    for (const p of ["payroll.read", "payroll.manage", "payroll.approve"] as const) {
      expect(hasPermission("manager", p)).toBe(false);
      expect(hasPermission("employee", p)).toBe(false);
      expect(hasPermission(null, p)).toBe(false);
    }
  });

  it("keeps the bank transfer file (payroll.approve) admin-only and payslip PDFs on payroll.read", () => {
    expect(hasPermission("tenant_admin", "payroll.approve")).toBe(true);
    expect(hasPermission("hr", "payroll.approve")).toBe(false);
    expect(hasPermission("hr", "payroll.read")).toBe(true);
    expect(hasPermission("tenant_admin", "payroll.read")).toBe(true);
    expect(hasPermission("manager", "payroll.read")).toBe(false);
  });

  it("lets HR and admin, not managers, edit the overtime rules", () => {
    expect(hasPermission("hr", "overtime.manage")).toBe(true);
    expect(hasPermission("tenant_admin", "overtime.manage")).toBe(true);
    expect(hasPermission("manager", "overtime.manage")).toBe(false);
    expect(hasPermission("manager", "overtime.read")).toBe(true);
  });

  it("only allows tenant_admin to change settings and company profile", () => {
    expect(hasPermission("tenant_admin", "settings.write")).toBe(true);
    expect(hasPermission("hr", "settings.write")).toBe(false);
    expect(hasPermission("hr", "company.write")).toBe(false);
  });
});

describe("navigation per role", () => {
  const hrefs = (role: TenantRole) => navForRole(role).flatMap((g) => g.items.map((i) => i.href));

  it("shows managers only what they can open", () => {
    const nav = hrefs("manager");
    expect(nav).toContain("/roster/team");
    expect(nav).toContain("/attendance/approvals");
    expect(nav).not.toContain("/roster");
    expect(nav).toContain("/leave/inbox");
    expect(nav).toContain("/leave/calendar");
    expect(nav).not.toContain("/leave/types");
    expect(nav).toContain("/overtime/inbox");
    expect(nav).toContain("/overtime/summary");
    expect(nav).toContain("/overtime/rules");
    expect(nav).not.toContain("/users");
    expect(nav).not.toContain("/audit-logs");
    for (const h of nav) expect(canAccessPath("manager", h)).toBe(true);
  });

  it("shows tenant admins everything", () => {
    expect(hrefs("tenant_admin")).toContain("/users");
    expect(hrefs("hr")).not.toContain("/users");
  });

  it("shows the payroll group to admin and HR only (salary data)", () => {
    for (const role of ["tenant_admin", "hr"] as const) {
      const nav = hrefs(role);
      for (const h of [
        "/payroll",
        "/payroll/salaries",
        "/payroll/components",
        "/payroll/settings",
      ]) {
        expect(nav).toContain(h);
        expect(canAccessPath(role, h)).toBe(true);
      }
    }
    for (const role of ["manager", "employee"] as const) {
      expect(hrefs(role).some((h) => h.startsWith("/payroll"))).toBe(false);
    }
  });

  it("shows Billing to the tenant admin only", () => {
    expect(hrefs("tenant_admin")).toContain("/billing");
    for (const role of ["hr", "manager", "employee"] as const) {
      expect(hrefs(role)).not.toContain("/billing");
      expect(hasPermission(role, "billing.read")).toBe(false);
    }
    expect(hasPermission("tenant_admin", "billing.read")).toBe(true);
    expect(requiredPermission("/billing/invoices/x")).toBe("billing.read");
  });

  it("gives employees no web navigation", () => {
    expect(navForRole("employee")).toEqual([]);
  });
});

describe("post-login redirect", () => {
  it("only accepts same-origin paths", () => {
    expect(safeNextPath("/employees?x=1")).toBe("/employees?x=1");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("/\\evil")).toBe("/");
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath("/login")).toBe("/");
  });

  it("knows the public pages", () => {
    expect(isPublicPath("/invite")).toBe(true);
    expect(isPublicPath("/employees")).toBe(false);
  });
});

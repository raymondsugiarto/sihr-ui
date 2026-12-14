import { describe, expect, it } from "vitest";
import {
  assignPlanSchema,
  createTenantSchema,
  parseFeatures,
  planSchema,
  platformUserSchema,
} from "./schemas";

describe("admin schemas", () => {
  const tenant = {
    companyName: "Beta Corp",
    companyCode: "beta01",
    adminFullName: "Bob",
    adminEmail: "bob@beta.test",
    password: "Init1alPass",
    timezone: "Asia/Jakarta",
    locale: "id" as const,
    phone: "",
    industry: "",
    planId: "",
  };

  it("validates and upper-cases the company code on tenant creation", () => {
    expect(createTenantSchema.parse(tenant).companyCode).toBe("BETA01");
    expect(createTenantSchema.safeParse({ ...tenant, companyCode: "b" }).success).toBe(false);
    expect(createTenantSchema.safeParse({ ...tenant, companyCode: "toolongcode123" }).success).toBe(
      false,
    );
  });

  it("parses plan features as a de-duplicated list", () => {
    expect(parseFeatures(" attendance, roster,,attendance ")).toEqual(["attendance", "roster"]);
    const plan = {
      code: "PRO",
      name: "Pro",
      description: "",
      maxEmployees: 200,
      features: "attendance",
      isActive: true,
    };
    expect(planSchema.safeParse(plan).success).toBe(true);
    expect(planSchema.safeParse({ ...plan, maxEmployees: 0 }).success).toBe(false);
    expect(planSchema.safeParse({ ...plan, code: "P-1" }).success).toBe(false);
  });

  it("only allows platform roles for staff accounts", () => {
    const u = {
      fullName: "Ops",
      email: "ops@saas.test",
      role: "support" as const,
      password: "S3cure-pass1",
    };
    expect(platformUserSchema.safeParse(u).success).toBe(true);
    expect(platformUserSchema.safeParse({ ...u, role: "tenant_admin" }).success).toBe(false);
  });

  it("treats an empty employee-limit override as 'use the plan limit'", () => {
    expect(assignPlanSchema.safeParse({ planId: "p", maxEmployees: Number.NaN }).success).toBe(
      true,
    );
    expect(assignPlanSchema.safeParse({ planId: "p", maxEmployees: 0 }).success).toBe(false);
    expect(assignPlanSchema.safeParse({ planId: "", maxEmployees: Number.NaN }).success).toBe(
      false,
    );
  });
});

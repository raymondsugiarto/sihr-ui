import { beforeEach, describe, expect, it } from "vitest";
import type { UserOutput } from "@hr/api/merchant";
import {
  decideLogin,
  forgetCompanyCode,
  initialCompanyCode,
  readRememberedCompanyCode,
  rememberCompanyCode,
} from "./session";

function user(role: UserOutput["role"]): Pick<{ user: UserOutput }, "user"> {
  return {
    user: {
      id: "u1",
      employeeId: null,
      email: "a@b.c",
      fullName: "A",
      role,
      status: "active",
      deviceBound: false,
      lastLoginAt: null,
      createdAt: "",
      updatedAt: "",
    },
  };
}

describe("remembered company code (PRD 3.9)", () => {
  beforeEach(() => window.localStorage.clear());

  it("stores the code upper-cased and reads it back", () => {
    expect(readRememberedCompanyCode()).toBe("");
    rememberCompanyCode("acme");
    expect(readRememberedCompanyCode()).toBe("ACME");
    forgetCompanyCode();
    expect(readRememberedCompanyCode()).toBe("");
  });

  it("prefers the code from an invite/reset link over the remembered one", () => {
    expect(initialCompanyCode("beta", "ACME")).toBe("BETA");
    expect(initialCompanyCode(null, "ACME")).toBe("ACME");
    expect(initialCompanyCode("  ", "ACME")).toBe("ACME");
  });
});

describe("portal access decision", () => {
  it("lets admins, HR and managers in and refuses employees", () => {
    expect(decideLogin(user("tenant_admin"))).toEqual({ ok: true });
    expect(decideLogin(user("hr"))).toEqual({ ok: true });
    expect(decideLogin(user("manager"))).toEqual({ ok: true });
    expect(decideLogin(user("employee"))).toEqual({ ok: false, reason: "employee_role" });
  });
});

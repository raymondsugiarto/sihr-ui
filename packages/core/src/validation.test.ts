import { describe, expect, it } from "vitest";
import {
  companyCodeSchema,
  isValidCompanyCode,
  normalizeCompanyCode,
  passwordSchema,
} from "./validation";

describe("company code", () => {
  it("accepts 4-12 letters/digits and upper-cases them (case-insensitive)", () => {
    expect(companyCodeSchema.parse("acme")).toBe("ACME");
    expect(companyCodeSchema.parse("  Acme2026 ")).toBe("ACME2026");
    expect(companyCodeSchema.parse("ABCDEFGHIJKL")).toBe("ABCDEFGHIJKL");
  });

  it("rejects too short, too long and non-alphanumeric codes", () => {
    for (const bad of ["abc", "ABCDEFGHIJKLM", "ac-me", "ac me", "acmé", ""]) {
      expect(companyCodeSchema.safeParse(bad).success, bad).toBe(false);
      expect(isValidCompanyCode(bad), bad).toBe(false);
    }
  });

  it("normalises for storage and comparison", () => {
    expect(normalizeCompanyCode(" acMe ")).toBe("ACME");
  });
});

describe("password policy", () => {
  it("mirrors the backend: >= 8 chars with a letter and a digit, <= 72", () => {
    expect(passwordSchema.safeParse("S3cure-pass1").success).toBe(true);
    expect(passwordSchema.safeParse("short1").success).toBe(false);
    expect(passwordSchema.safeParse("allletters").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(false);
    expect(passwordSchema.safeParse(`a1${"x".repeat(71)}`).success).toBe(false);
  });
});

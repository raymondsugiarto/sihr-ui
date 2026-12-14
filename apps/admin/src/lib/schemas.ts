import { z } from "zod";
import { codeSchema, companyCodeSchema, emailSchema, passwordSchema } from "@hr/core/validation";

/** POST /platform/tenants (sign-up payload + optional plan). */
export const createTenantSchema = z.object({
  companyName: z.string().trim().min(2, "At least 2 characters").max(255),
  companyCode: companyCodeSchema,
  adminFullName: z.string().trim().min(2, "At least 2 characters").max(255),
  adminEmail: emailSchema,
  password: passwordSchema,
  timezone: z.string().min(1),
  locale: z.enum(["en", "id"]),
  phone: z.string().trim().max(50),
  industry: z.string().trim().max(100),
  planId: z.string(),
});

/** Plans: comma-separated features in the form, `string[]` on the wire. */
export const planSchema = z.object({
  code: codeSchema,
  name: z.string().trim().min(2, "At least 2 characters").max(255),
  description: z.string().trim().max(2000),
  maxEmployees: z.number({ error: "Enter a number" }).int().min(1).max(1_000_000),
  features: z
    .string()
    .max(2600)
    .refine(
      (v) => parseFeatures(v).every((f) => f.length <= 50),
      "Each feature is at most 50 characters",
    )
    .refine((v) => parseFeatures(v).length <= 50, "At most 50 features"),
  isActive: z.boolean(),
});

export function parseFeatures(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean),
    ),
  ];
}

export const platformUserSchema = z.object({
  fullName: z.string().trim().min(2, "At least 2 characters").max(255),
  email: emailSchema,
  role: z.enum(["super_admin", "support", "finance"]),
  password: passwordSchema,
});

export const assignPlanSchema = z.object({
  planId: z.string().min(1, "Pick a plan"),
  maxEmployees: z.union([z.nan(), z.number().int().min(1).max(1_000_000)]),
});

export type CreateTenantValues = z.input<typeof createTenantSchema>;
export type PlanValues = z.infer<typeof planSchema>;

/**
 * Merchant Portal API (tenant users). Only uses merchant tokens; never imports platform modules.
 */
import type { ApiClient } from "../core/client";
import { createAttendanceApi } from "./attendance";
import { createAuditApi } from "./audit";
import { createBillingApi } from "./billing";
import { createAuthApi, createUserApi } from "./auth";
import { createEmployeeApi } from "./employee";
import { createApprovalsApi } from "./approvals";
import { createLeaveApi } from "./leave";
import { createNotificationApi } from "./notifications";
import { createPayrollApi } from "./payroll";
import { createReportApi } from "./reports";
import { createOvertimeApi } from "./overtime";
import { createDepartmentApi, createPositionApi, createWorkLocationApi } from "./organization";
import {
  createHolidayApi,
  createRosterApi,
  createRosterTemplateApi,
  createShiftApi,
} from "./roster";
import { createTenantApi } from "./tenant";

export * from "./auth";
export * from "./tenant";
export * from "./organization";
export * from "./employee";
export * from "./audit";
export * from "./attendance";
export * from "./roster";
export * from "./leave";
export * from "./overtime";
export * from "./approvals";
export * from "./notifications";
export * from "./reports";
export * from "./payroll";
export * from "./payroll-statutory";
export * from "./billing";

/** Refresh endpoint of the merchant portal. */
export const MERCHANT_REFRESH_PATH = "/auth/refresh";

export function createMerchantApi(c: ApiClient) {
  return {
    auth: createAuthApi(c),
    users: createUserApi(c),
    tenant: createTenantApi(c),
    departments: createDepartmentApi(c),
    positions: createPositionApi(c),
    workLocations: createWorkLocationApi(c),
    employees: createEmployeeApi(c),
    audit: createAuditApi(c),
    attendance: createAttendanceApi(c),
    shifts: createShiftApi(c),
    holidays: createHolidayApi(c),
    roster: createRosterApi(c),
    rosterTemplates: createRosterTemplateApi(c),
    leave: createLeaveApi(c),
    overtime: createOvertimeApi(c),
    approvals: createApprovalsApi(c),
    notifications: createNotificationApi(c),
    reports: createReportApi(c),
    payroll: createPayrollApi(c),
    billing: createBillingApi(c),
  };
}

export type MerchantApi = ReturnType<typeof createMerchantApi>;

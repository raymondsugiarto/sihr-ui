import type { CreateEmployeeInput, EmployeeOutput } from "@hr/api/merchant";
import type { EmployeeValues } from "./schemas";

export function emptyEmployeeValues(today: string): EmployeeValues {
  return {
    employeeNumber: "",
    fullName: "",
    email: "",
    phone: "",
    gender: "",
    birthDate: "",
    address: "",
    emergencyContact: { name: "", phone: "", relation: "" },
    departmentId: "",
    positionId: "",
    managerId: "",
    workLocationIds: [],
    primaryWorkLocationId: "",
    joinDate: today,
    employmentType: "permanent",
    status: "active",
    terminationDate: "",
  };
}

/** Backend output → form values (nulls become empty strings). */
export function employeeToValues(e: EmployeeOutput): EmployeeValues {
  return {
    employeeNumber: e.employeeNumber,
    fullName: e.fullName,
    email: e.email,
    phone: e.phone,
    gender: e.gender,
    birthDate: e.birthDate ?? "",
    address: e.address,
    emergencyContact: { ...e.emergencyContact },
    departmentId: e.departmentId ?? "",
    positionId: e.positionId ?? "",
    managerId: e.managerId ?? "",
    workLocationIds: [...e.workLocationIds],
    primaryWorkLocationId: e.primaryWorkLocationId ?? "",
    joinDate: e.joinDate ?? "",
    employmentType: e.employmentType,
    status: e.status,
    terminationDate: e.terminationDate ?? "",
  };
}

/**
 * Form values → POST/PUT body. PUT is a full replace, so every field is sent. The primary
 * location defaults to the first assigned one (the backend treats the first as primary in CSV).
 */
export function valuesToEmployeeInput(v: EmployeeValues): CreateEmployeeInput {
  const primary =
    v.primaryWorkLocationId && v.workLocationIds.includes(v.primaryWorkLocationId)
      ? v.primaryWorkLocationId
      : (v.workLocationIds[0] ?? "");
  return {
    ...v,
    emergencyContact: { ...v.emergencyContact },
    workLocationIds: [...v.workLocationIds],
    primaryWorkLocationId: primary,
  };
}

/** Field paths of the employee form that a 422 may target. */
export const EMPLOYEE_FIELDS = [
  "employeeNumber",
  "fullName",
  "email",
  "phone",
  "gender",
  "birthDate",
  "address",
  "emergencyContact.name",
  "emergencyContact.phone",
  "emergencyContact.relation",
  "departmentId",
  "positionId",
  "managerId",
  "workLocationIds",
  "primaryWorkLocationId",
  "joinDate",
  "employmentType",
  "status",
  "terminationDate",
] as const;

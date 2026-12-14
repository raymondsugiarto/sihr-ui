/** module/employee: employees, CSV import/export, photo, documents, invite/deactivate. */
import { seg, unwrap, type ApiClient, type DownloadResult } from "../core/client";
import type { ExportFormat, ListOutput, PaginationInput } from "../core/types";
import type { InviteOutput, TenantRole } from "./auth";

export type EmployeeStatus = "active" | "inactive" | "terminated";
export type EmploymentType = "permanent" | "contract" | "part_time";
export type Gender = "male" | "female" | "other" | "undisclosed";
export type DocumentType = "id_card" | "contract" | "other";

export const EMPLOYEE_STATUSES: readonly EmployeeStatus[] = ["active", "inactive", "terminated"];
export const EMPLOYMENT_TYPES: readonly EmploymentType[] = ["permanent", "contract", "part_time"];
export const GENDERS: readonly Gender[] = ["male", "female", "other", "undisclosed"];
export const DOCUMENT_TYPES: readonly DocumentType[] = ["id_card", "contract", "other"];

export interface EmergencyContactInput {
  name: string;
  phone: string;
  relation: string;
}

/** POST /employees and the full body of PUT /employees/:id. Empty strings mean "not set". */
export interface CreateEmployeeInput {
  employeeNumber: string;
  fullName: string;
  email: string;
  phone: string;
  gender: Gender | "";
  birthDate: string;
  address: string;
  emergencyContact: EmergencyContactInput;
  departmentId: string;
  positionId: string;
  managerId: string;
  workLocationIds: string[];
  primaryWorkLocationId: string;
  joinDate: string;
  employmentType: EmploymentType;
  status: EmployeeStatus | "";
  terminationDate: string;
}
export type UpdateEmployeeInput = CreateEmployeeInput;

export interface ListEmployeesInput extends PaginationInput {
  search?: string;
  departmentId?: string;
  positionId?: string;
  workLocationId?: string;
  managerId?: string;
  status?: EmployeeStatus;
  employmentType?: EmploymentType;
}

export interface EmergencyContactOutput {
  name: string;
  phone: string;
  relation: string;
}

export interface EmployeeOutput {
  id: string;
  employeeNumber: string;
  fullName: string;
  email: string;
  phone: string;
  hasPhoto: boolean;
  gender: Gender | "";
  /** civil.Date: "YYYY-MM-DD" or null */
  birthDate: string | null;
  address: string;
  emergencyContact: EmergencyContactOutput;
  departmentId: string | null;
  positionId: string | null;
  managerId: string | null;
  workLocationIds: string[];
  primaryWorkLocationId: string | null;
  joinDate: string | null;
  employmentType: EmploymentType;
  status: EmployeeStatus;
  terminationDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RefOutput {
  id: string;
  code?: string;
  name: string;
}

export interface AccountRef {
  userId: string;
  role: TenantRole;
  status: string;
}

/** ?view=detail */
export interface EmployeeDetailOutput extends EmployeeOutput {
  department: RefOutput | null;
  position: RefOutput | null;
  manager: RefOutput | null;
  workLocations: RefOutput[];
  account: AccountRef | null;
}

export interface InviteEmployeeInput {
  role?: TenantRole;
}

export interface DeactivateEmployeeInput {
  terminate: boolean;
  terminationDate?: string;
}

export interface DocumentOutput {
  id: string;
  employeeId: string;
  documentType: DocumentType;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedBy: string;
  createdAt: string;
}

export interface ImportOutput {
  created: number;
  updated: number;
  total: number;
}

/** CSV columns (import = export), in backend order. */
export const EMPLOYEE_CSV_COLUMNS = [
  "employeeNumber",
  "fullName",
  "email",
  "phone",
  "gender",
  "birthDate",
  "address",
  "emergencyContactName",
  "emergencyContactPhone",
  "emergencyContactRelation",
  "departmentCode",
  "positionCode",
  "managerEmployeeNumber",
  "workLocationCodes",
  "joinDate",
  "employmentType",
  "status",
  "terminationDate",
] as const;

export const EMPLOYEE_CSV_REQUIRED = ["employeeNumber", "fullName", "joinDate", "employmentType"];

function fileForm(file: File, extra: Record<string, string> = {}): FormData {
  const fd = new FormData();
  fd.append("file", file);
  for (const [k, v] of Object.entries(extra)) fd.append(k, v);
  return fd;
}

export function createEmployeeApi(c: ApiClient) {
  const byId = (id: string) => `/employees/${seg(id)}`;
  return {
    async list(
      input: ListEmployeesInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<EmployeeOutput>> {
      return unwrap(
        await c.get<ListOutput<EmployeeOutput>>("/employees", { query: { ...input }, signal }),
      );
    },
    async listDetailed(
      input: ListEmployeesInput = {},
      signal?: AbortSignal,
    ): Promise<ListOutput<EmployeeDetailOutput>> {
      return unwrap(
        await c.get<ListOutput<EmployeeDetailOutput>>("/employees", {
          query: { ...input, view: "detail" },
          signal,
        }),
      );
    },
    async get(id: string, signal?: AbortSignal): Promise<EmployeeDetailOutput> {
      return unwrap(
        await c.get<EmployeeDetailOutput>(byId(id), { query: { view: "detail" }, signal }),
      );
    },
    async create(input: CreateEmployeeInput): Promise<EmployeeOutput> {
      return unwrap(await c.post<EmployeeOutput>("/employees", input));
    },
    async update(id: string, input: UpdateEmployeeInput): Promise<EmployeeOutput> {
      return unwrap(await c.put<EmployeeOutput>(byId(id), input));
    },
    /** Soft delete (prefer deactivate/terminate). */
    async remove(id: string): Promise<void> {
      await c.delete(byId(id));
    },
    async invite(id: string, input: InviteEmployeeInput = {}): Promise<InviteOutput> {
      return unwrap(await c.post<InviteOutput>(`${byId(id)}/invite`, input));
    },
    async deactivate(id: string, input: DeactivateEmployeeInput): Promise<EmployeeOutput> {
      return unwrap(await c.post<EmployeeOutput>(`${byId(id)}/deactivate`, input));
    },
    /** All-or-nothing upsert; a 422 carries `row N: field` details. */
    async importCsv(file: File): Promise<ImportOutput> {
      return unwrap(await c.post<ImportOutput>("/employees/import", fileForm(file)));
    },
    async exportCsv(
      input: ListEmployeesInput = {},
      format: ExportFormat = "csv",
    ): Promise<DownloadResult> {
      return c.download("/employees/export", { query: { ...input, format } });
    },
    async photo(id: string, signal?: AbortSignal): Promise<DownloadResult> {
      return c.download(`${byId(id)}/photo`, { signal });
    },
    async setPhoto(id: string, file: File): Promise<EmployeeOutput> {
      return unwrap(await c.put<EmployeeOutput>(`${byId(id)}/photo`, fileForm(file)));
    },
    async listDocuments(id: string, signal?: AbortSignal): Promise<ListOutput<DocumentOutput>> {
      return unwrap(await c.get<ListOutput<DocumentOutput>>(`${byId(id)}/documents`, { signal }));
    },
    async uploadDocument(
      id: string,
      documentType: DocumentType,
      file: File,
    ): Promise<DocumentOutput> {
      return unwrap(
        await c.post<DocumentOutput>(`${byId(id)}/documents`, fileForm(file, { documentType })),
      );
    },
    async downloadDocument(id: string, docId: string): Promise<DownloadResult> {
      return c.download(`${byId(id)}/documents/${seg(docId)}`);
    },
    async removeDocument(id: string, docId: string): Promise<void> {
      await c.delete(`${byId(id)}/documents/${seg(docId)}`);
    },
  };
}

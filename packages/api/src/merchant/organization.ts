/** module/organization: departments, job positions, work locations (geofence). */
import { seg, unwrap, type ApiClient } from "../core/client";
import type { ListOutput, PaginationInput } from "../core/types";

export interface ListMasterInput extends PaginationInput {
  search?: string;
}

export interface CreateDepartmentInput {
  code: string;
  name: string;
  description?: string;
}
export type UpdateDepartmentInput = CreateDepartmentInput;

export interface DepartmentOutput {
  id: string;
  code: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePositionInput {
  code: string;
  name: string;
  departmentId?: string;
  description?: string;
}
export type UpdatePositionInput = CreatePositionInput;

export interface PositionOutput {
  id: string;
  code: string;
  name: string;
  departmentId: string | null;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWorkLocationInput {
  code: string;
  name: string;
  address?: string;
  latitude: number;
  longitude: number;
  /** 10 .. 100 000 m */
  radiusMeters: number;
  isActive?: boolean;
}
export type UpdateWorkLocationInput = CreateWorkLocationInput;

export interface WorkLocationOutput {
  id: string;
  code: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

function crud<TIn, TOut>(c: ApiClient, root: string) {
  const byId = (id: string) => `${root}/${seg(id)}`;
  return {
    async list(input: ListMasterInput = {}, signal?: AbortSignal): Promise<ListOutput<TOut>> {
      return unwrap(await c.get<ListOutput<TOut>>(root, { query: { ...input }, signal }));
    },
    async get(id: string, signal?: AbortSignal): Promise<TOut> {
      return unwrap(await c.get<TOut>(byId(id), { signal }));
    },
    async create(input: TIn): Promise<TOut> {
      return unwrap(await c.post<TOut>(root, input));
    },
    /** Full update (PUT). */
    async update(id: string, input: TIn): Promise<TOut> {
      return unwrap(await c.put<TOut>(byId(id), input));
    },
    /** Soft delete; 409 while in use. */
    async remove(id: string): Promise<void> {
      await c.delete(byId(id));
    },
  };
}

export function createDepartmentApi(c: ApiClient) {
  return crud<CreateDepartmentInput, DepartmentOutput>(c, "/departments");
}
export function createPositionApi(c: ApiClient) {
  return crud<CreatePositionInput, PositionOutput>(c, "/positions");
}
export function createWorkLocationApi(c: ApiClient) {
  return crud<CreateWorkLocationInput, WorkLocationOutput>(c, "/work-locations");
}

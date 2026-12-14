"use client";

import * as React from "react";
import type {
  DepartmentOutput,
  PositionOutput,
  ShiftOutput,
  WorkLocationOutput,
} from "@hr/api/merchant";
import type { ListOutput } from "@hr/api/core";
import { loadAllPages } from "@hr/ui/hooks/use-api";
import { api } from "@/lib/api";

export interface MasterData {
  departments: DepartmentOutput[];
  positions: PositionOutput[];
  workLocations: WorkLocationOutput[];
  shifts: ShiftOutput[];
}

const EMPTY: MasterData = { departments: [], positions: [], workLocations: [], shifts: [] };

let cache: Promise<MasterData> | null = null;

/** Drops the cached master data (call after creating/editing departments, shifts, ...). */
export function invalidateMasterData(): void {
  cache = null;
}

function loadMasterData(): Promise<MasterData> {
  if (!cache) {
    const all = <T>(fn: (page: number) => Promise<ListOutput<T>>) =>
      loadAllPages(fn).catch(() => [] as T[]);
    cache = Promise.all([
      all((page) => api.departments.list({ page, pageSize: 100 })),
      all((page) => api.positions.list({ page, pageSize: 100 })),
      all((page) => api.workLocations.list({ page, pageSize: 100 })),
      all((page) => api.shifts.list({ page, pageSize: 100 })),
    ]).then(([departments, positions, workLocations, shifts]) => ({
      departments,
      positions,
      workLocations,
      shifts,
    }));
    cache.catch(() => {
      cache = null;
    });
  }
  return cache;
}

/** Departments, positions, work locations and shifts for selects and lookups (cached). */
export function useMasterData(): MasterData & { loading: boolean; refresh: () => void } {
  const [data, setData] = React.useState<MasterData>(EMPTY);
  const [loading, setLoading] = React.useState(true);
  const [key, setKey] = React.useState(0);

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    loadMasterData()
      .then((d) => alive && setData(d))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [key]);

  const refresh = React.useCallback(() => {
    invalidateMasterData();
    setKey((k) => k + 1);
  }, []);

  return { ...data, loading, refresh };
}

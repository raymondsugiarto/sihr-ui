"use client";

import * as React from "react";
import { ApiError, errorMessage } from "@hr/api/core";
import type { EmployeeOutput, RosterOutput } from "@hr/api/merchant";
import { loadAllPages } from "@hr/ui/hooks/use-api";
import { api } from "@/lib/api";

export type RosterState =
  | { kind: "loading" }
  | { kind: "ok"; employees: EmployeeOutput[]; roster: RosterOutput }
  | { kind: "forbidden"; message: string }
  | { kind: "error"; message: string };

interface UseRosterOptions {
  startDate: string;
  endDate: string;
  departmentId?: string;
  /** "manage" = HR planner (drafts + published), "team" = published team view. */
  mode: "manage" | "team";
}

/**
 * Employees (active, up to 5 pages × 100) + the roster of the range. The roster API returns no
 * employee names, so both are loaded and joined client-side.
 */
export function useRoster({ startDate, endDate, departmentId, mode }: UseRosterOptions) {
  const [state, setState] = React.useState<RosterState>({ kind: "loading" });
  const [key, setKey] = React.useState(0);

  React.useEffect(() => {
    const ctrl = new AbortController();
    setState((p) => (p.kind === "ok" ? p : { kind: "loading" }));
    const range = { startDate, endDate, departmentId: departmentId || undefined };
    Promise.all([
      loadAllPages(
        (page) =>
          api.employees.list(
            { status: "active", departmentId: departmentId || undefined, page, pageSize: 100 },
            ctrl.signal,
          ),
        5,
      ),
      mode === "manage" ? api.roster.list(range, ctrl.signal) : api.roster.team(range, ctrl.signal),
    ])
      .then(([employees, roster]) => {
        if (ctrl.signal.aborted) return;
        employees.sort((a, b) => a.fullName.localeCompare(b.fullName));
        setState({ kind: "ok", employees, roster });
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        if (err instanceof ApiError && err.status === 403)
          setState({ kind: "forbidden", message: err.message });
        else setState({ kind: "error", message: errorMessage(err, "Failed to load the roster.") });
      });
    return () => ctrl.abort();
  }, [startDate, endDate, departmentId, mode, key]);

  const reload = React.useCallback(() => setKey((k) => k + 1), []);
  return { state, reload };
}

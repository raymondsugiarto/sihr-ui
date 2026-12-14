"use client";

import * as React from "react";
import type { EmployeeStatus } from "@hr/api/merchant";
import { useDebouncedValue } from "@hr/ui/hooks/use-debounced-value";
import type { SelectOption } from "@hr/ui/components/search-select";
import { api } from "@/lib/api";

const SEARCH_LIMIT = 20;

/** Server-side employee search for pickers (manager, filters). Debounced + abortable. */
export function useEmployeeOptions(opts: { status?: EmployeeStatus; excludeId?: string } = {}) {
  const { status, excludeId } = opts;
  const [query, setQuery] = React.useState("");
  const debounced = useDebouncedValue(query.trim(), 250);
  const [state, setState] = React.useState<{ options: SelectOption[]; loading: boolean }>({
    options: [],
    loading: true,
  });

  React.useEffect(() => {
    const ctrl = new AbortController();
    setState((p) => ({ ...p, loading: true }));
    api.employees
      .list(
        { search: debounced || undefined, status, page: 1, pageSize: SEARCH_LIMIT },
        ctrl.signal,
      )
      .then((res) =>
        setState({
          loading: false,
          options: res.items
            .filter((e) => e.id !== excludeId)
            .map((e) => ({ value: e.id, label: e.fullName, description: e.employeeNumber })),
        }),
      )
      .catch(() => {
        if (!ctrl.signal.aborted) setState({ options: [], loading: false });
      });
    return () => ctrl.abort();
  }, [debounced, status, excludeId]);

  return { ...state, query, setQuery };
}

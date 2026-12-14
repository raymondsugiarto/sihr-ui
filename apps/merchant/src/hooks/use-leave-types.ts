"use client";

import * as React from "react";
import type { LeaveTypeOutput } from "@hr/api/merchant";
import { loadAllPages } from "@hr/ui/hooks/use-api";
import { api } from "@/lib/api";

/** All leave types (for filters and pickers). A failed load leaves the list empty. */
export function useLeaveTypes(opts: { activeOnly?: boolean } = {}) {
  const { activeOnly } = opts;
  const [types, setTypes] = React.useState<LeaveTypeOutput[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    loadAllPages((page) => api.leave.listTypes({ page, pageSize: 100, activeOnly }))
      .then((items) => alive && setTypes(items))
      .catch(() => alive && setTypes([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [activeOnly]);

  return { types, loading };
}

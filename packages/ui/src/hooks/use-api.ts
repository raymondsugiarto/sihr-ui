"use client";

import * as React from "react";
import { ApiError, errorMessage, type ListOutput, type PaginationOutput } from "@hr/api/core";

export type ListState<T> =
  | { kind: "loading" }
  | { kind: "ok"; items: T[]; pagination: PaginationOutput }
  | { kind: "forbidden"; message: string }
  | { kind: "error"; message: string };

export type ResourceState<T> =
  | { kind: "loading" }
  | { kind: "ok"; data: T }
  | { kind: "forbidden"; message: string }
  | { kind: "notFound"; message: string }
  | { kind: "error"; message: string };

/**
 * Loads a list with an AbortSignal; aborts superseded requests, ignores results after abort and
 * keeps the previous data while reloading. `load` must be memoised (useCallback) on its params.
 */
export function useApiList<T>(
  load: (signal: AbortSignal) => Promise<ListOutput<T>>,
  fallbackError = "Failed to load.",
) {
  const [state, setState] = React.useState<ListState<T>>({ kind: "loading" });
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    const ctrl = new AbortController();
    setState((prev) => (prev.kind === "ok" ? prev : { kind: "loading" }));
    load(ctrl.signal)
      .then((res) => {
        if (!ctrl.signal.aborted)
          setState({ kind: "ok", items: res.items, pagination: res.pagination });
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        if (err instanceof ApiError && err.status === 403)
          setState({ kind: "forbidden", message: err.message });
        else setState({ kind: "error", message: errorMessage(err, fallbackError) });
      });
    return () => ctrl.abort();
  }, [load, reloadKey, fallbackError]);

  const reload = React.useCallback(() => setReloadKey((k) => k + 1), []);
  return { state, reload, setState };
}

/** Same contract as useApiList for a single resource (404 → notFound). */
export function useApiResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
  fallbackError = "Failed to load.",
) {
  const [state, setState] = React.useState<ResourceState<T>>({ kind: "loading" });
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    const ctrl = new AbortController();
    setState((prev) => (prev.kind === "ok" ? prev : { kind: "loading" }));
    load(ctrl.signal)
      .then((data) => {
        if (!ctrl.signal.aborted) setState({ kind: "ok", data });
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        if (err instanceof ApiError && err.status === 403)
          setState({ kind: "forbidden", message: err.message });
        else if (err instanceof ApiError && err.status === 404)
          setState({ kind: "notFound", message: err.message });
        else setState({ kind: "error", message: errorMessage(err, fallbackError) });
      });
    return () => ctrl.abort();
  }, [load, reloadKey, fallbackError]);

  const reload = React.useCallback(() => setReloadKey((k) => k + 1), []);
  return { state, reload, setState };
}

/**
 * Loads every page of a list (pageSize 100, the backend max) for pickers and grids.
 * Stops at `maxPages` to stay bounded.
 */
export async function loadAllPages<T>(
  loadPage: (page: number) => Promise<ListOutput<T>>,
  maxPages = 20,
): Promise<T[]> {
  const first = await loadPage(1);
  const items = [...first.items];
  const pages = Math.min(first.pagination.totalPages, maxPages);
  for (let p = 2; p <= pages; p++) items.push(...(await loadPage(p)).items);
  return items;
}

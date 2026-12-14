/**
 * The only module that calls `fetch`. One client per portal (merchant / platform): each has its
 * own base URL, token store and refresh endpoint, so tokens of one portal are never sent to the
 * other.
 *
 * Refresh handling (backend: short-lived access token + rotating refresh token with reuse
 * detection — replaying an already-rotated refresh token revokes every session of the user):
 *  - Before a request, an access token that expires within `refreshSkewMs` is refreshed first.
 *  - A 401 on an authenticated request triggers one refresh and one retry.
 *  - Refreshes are single-flight per client and serialised across tabs with the Web Locks API;
 *    inside the lock the store is re-read, and if another tab/request already rotated the
 *    token the new one is used instead of refreshing again (which would replay a rotated token
 *    and log the user out everywhere).
 *  - A refresh rejected with 401 ends the session: tokens are cleared and `onSessionExpired`
 *    fires. Network failures keep the tokens (the user may simply be offline).
 */
import { ApiError } from "./error";
import { toSessionTokens, type SessionTokens, type TokenStore } from "./token-store";
import type { ApiCode, ApiResponse, TokenOutput } from "./types";

type QueryValue = string | number | boolean | null | undefined | readonly string[];

export interface RequestOptions {
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
  /** Send the bearer token and apply refresh handling (default true). */
  auth?: boolean;
}

export interface DownloadResult {
  blob: Blob;
  /** From Content-Disposition, if present. */
  filename: string | null;
  contentType: string;
}

export type SessionEndReason = "expired" | "revoked";

export interface ApiClientOptions {
  /** e.g. "/api/v1" (same origin, proxied in dev) or "https://api.example.com/api/v1". */
  baseUrl: string;
  tokenStore: TokenStore;
  /** Path of the portal's refresh endpoint ("/auth/refresh" or "/platform/auth/refresh"). */
  refreshPath: string;
  /** Called once when the session cannot be refreshed any more. */
  onSessionExpired?: (reason: SessionEndReason) => void;
  /** Called for every ApiError thrown by an authenticated request (e.g. tenant suspended). */
  onError?: (err: ApiError) => void;
  /** Name for the cross-tab Web Lock (one per portal). */
  lockName?: string;
  /** Refresh proactively when the access token expires within this window (default 30 s). */
  refreshSkewMs?: number;
  fetch?: typeof fetch;
  now?: () => number;
  /** Override the lock implementation (tests). Defaults to navigator.locks when available. */
  withLock?: <T>(name: string, fn: () => Promise<T>) => Promise<T>;
}

export interface ApiClient {
  get<T>(path: string, opts?: RequestOptions): Promise<ApiResponse<T>>;
  post<T>(path: string, body?: unknown, opts?: RequestOptions): Promise<ApiResponse<T>>;
  put<T>(path: string, body?: unknown, opts?: RequestOptions): Promise<ApiResponse<T>>;
  patch<T>(path: string, body?: unknown, opts?: RequestOptions): Promise<ApiResponse<T>>;
  delete<T = void>(path: string, opts?: RequestOptions): Promise<ApiResponse<T>>;
  /** GET a file (CSV export, photo, document). */
  download(path: string, opts?: RequestOptions): Promise<DownloadResult>;
  /** Refreshes the session now. Resolves false when the session is over. */
  refresh(): Promise<boolean>;
  readonly tokens: TokenStore;
}

/** Returns `data` from a response that must carry one. */
export function unwrap<T>(res: ApiResponse<T>): T {
  if (res.data === undefined) {
    throw new ApiError(500, "INTERNAL_ERROR", "Response has no data.");
  }
  return res.data;
}

function defaultWithLock<T>(name: string, fn: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (locks && typeof locks.request === "function") {
    return locks.request(name, fn) as Promise<T>;
  }
  return fn();
}

function filenameFrom(disposition: string | null): string | null {
  if (!disposition) return null;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  if (star?.[1]) return decodeURIComponent(star[1]);
  const plain = /filename="?([^";]+)"?/i.exec(disposition);
  return plain?.[1] ?? null;
}

type RefreshResult = "ok" | "invalid" | "network";

export function createApiClient(options: ApiClientOptions): ApiClient {
  const {
    baseUrl,
    tokenStore,
    refreshPath,
    onSessionExpired,
    onError,
    lockName = "hr-api-refresh",
    refreshSkewMs = 30_000,
    now = () => Date.now(),
    withLock = defaultWithLock,
  } = options;
  const doFetch: typeof fetch = (...args) => (options.fetch ?? globalThis.fetch)(...args);

  let inflight: Promise<RefreshResult> | null = null;

  function buildUrl(path: string, query?: RequestOptions["query"]): string {
    const origin =
      typeof window !== "undefined" && window.location
        ? window.location.origin
        : "http://localhost";
    const url = new URL(`${baseUrl}${path}`, origin);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value === undefined || value === null || value === "") continue;
      if (Array.isArray(value)) value.forEach((v) => url.searchParams.append(key, String(v)));
      else url.searchParams.set(key, String(value));
    }
    return url.toString();
  }

  async function send(
    method: string,
    path: string,
    body: unknown,
    opts: RequestOptions,
    token: string | null,
  ): Promise<Response> {
    const headers: Record<string, string> = { Accept: "application/json" };
    const isForm = typeof FormData !== "undefined" && body instanceof FormData;
    if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    try {
      return await doFetch(buildUrl(path, opts.query), {
        method,
        headers,
        body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
        cache: "no-store",
        signal: opts.signal,
      });
    } catch (err) {
      if (
        (err instanceof DOMException && err.name === "AbortError") ||
        opts.signal?.aborted === true
      ) {
        throw new ApiError(0, "ABORTED", "Request was cancelled.");
      }
      throw new ApiError(0, "NETWORK_ERROR", "Cannot reach the server. Check your connection.");
    }
  }

  async function toError(res: Response): Promise<ApiError> {
    const requestId = res.headers.get("X-Request-ID") ?? undefined;
    const parsed = (await res.json().catch(() => null)) as ApiResponse<unknown> | null;
    return new ApiError(
      res.status,
      (parsed?.code as ApiCode | undefined) ??
        (res.status === 401 ? "UNAUTHORIZED" : "INTERNAL_ERROR"),
      parsed?.message || res.statusText || `HTTP ${res.status}`,
      parsed?.errors ?? [],
      requestId,
    );
  }

  async function rotate(usedAccessToken: string | null): Promise<RefreshResult> {
    return withLock(lockName, async () => {
      const current = tokenStore.read();
      if (!current) return "invalid";
      // Another tab or request already rotated while we waited: use its token.
      if (usedAccessToken !== null && current.accessToken !== usedAccessToken) return "ok";
      let res: Response;
      try {
        res = await send("POST", refreshPath, { refreshToken: current.refreshToken }, {}, null);
      } catch {
        return "network";
      }
      if (res.ok) {
        const env = (await res.json().catch(() => null)) as ApiResponse<TokenOutput> | null;
        if (env?.code === "SUCCESS" && env.data) {
          tokenStore.write(toSessionTokens(env.data));
          return "ok";
        }
        return "network";
      }
      if (res.status === 401 || res.status === 403 || res.status === 422 || res.status === 400) {
        // Invalid, expired or reused (the backend then revokes every session of the user).
        tokenStore.write(null);
        return "invalid";
      }
      return "network";
    });
  }

  function refreshOnce(usedAccessToken: string | null): Promise<RefreshResult> {
    if (!inflight) {
      inflight = rotate(usedAccessToken).finally(() => {
        inflight = null;
      });
    }
    return inflight;
  }

  function endSession(reason: SessionEndReason) {
    tokenStore.write(null);
    onSessionExpired?.(reason);
  }

  function isExpiring(tokens: SessionTokens): boolean {
    const exp = Date.parse(tokens.expiresAt);
    return Number.isFinite(exp) && exp - now() <= refreshSkewMs;
  }

  async function execute(
    method: string,
    path: string,
    body: unknown,
    opts: RequestOptions = {},
  ): Promise<Response> {
    const auth = opts.auth !== false;
    if (!auth) return send(method, path, body, opts, null);

    let tokens = tokenStore.read();
    if (tokens && isExpiring(tokens)) {
      const r = await refreshOnce(tokens.accessToken);
      if (r === "invalid") {
        endSession("expired");
        throw new ApiError(401, "UNAUTHORIZED", "Your session has expired. Please sign in again.");
      }
      tokens = tokenStore.read();
    }

    const used = tokens?.accessToken ?? null;
    let res = await send(method, path, body, opts, used);
    if (res.status === 401 && tokens) {
      const r = await refreshOnce(used);
      if (r === "ok") {
        const fresh = tokenStore.read();
        res = await send(method, path, body, opts, fresh?.accessToken ?? null);
        if (res.status === 401) endSession("revoked");
      } else if (r === "invalid") {
        endSession("expired");
      }
    }
    return res;
  }

  async function request<T>(
    method: string,
    path: string,
    body: unknown,
    opts: RequestOptions = {},
  ): Promise<ApiResponse<T>> {
    try {
      const res = await execute(method, path, body, opts);
      if (res.status === 204) {
        return { code: "SUCCESS", message: "", errors: [], timestamp: new Date().toISOString() };
      }
      if (!res.ok) throw await toError(res);
      const parsed = (await res.json().catch(() => null)) as ApiResponse<T> | null;
      if (!parsed || parsed.code !== "SUCCESS") {
        throw new ApiError(
          res.status,
          parsed?.code ?? "INTERNAL_ERROR",
          parsed?.message ?? "Unexpected response from the server.",
          parsed?.errors ?? [],
          res.headers.get("X-Request-ID") ?? undefined,
        );
      }
      return parsed;
    } catch (err) {
      if (err instanceof ApiError && opts.auth !== false && !err.isAborted) onError?.(err);
      throw err;
    }
  }

  async function download(path: string, opts: RequestOptions = {}): Promise<DownloadResult> {
    try {
      const res = await execute("GET", path, undefined, opts);
      if (!res.ok) throw await toError(res);
      return {
        blob: await res.blob(),
        filename: filenameFrom(res.headers.get("Content-Disposition")),
        contentType: res.headers.get("Content-Type") ?? "application/octet-stream",
      };
    } catch (err) {
      if (err instanceof ApiError && !err.isAborted) onError?.(err);
      throw err;
    }
  }

  return {
    get: (path, opts) => request("GET", path, undefined, opts),
    post: (path, body, opts) => request("POST", path, body, opts),
    put: (path, body, opts) => request("PUT", path, body, opts),
    patch: (path, body, opts) => request("PATCH", path, body, opts),
    delete: (path, opts) => request("DELETE", path, undefined, opts),
    download,
    async refresh() {
      const tokens = tokenStore.read();
      if (!tokens) return false;
      const r = await refreshOnce(tokens.accessToken);
      if (r === "invalid") endSession("expired");
      return r === "ok";
    },
    tokens: tokenStore,
  };
}

/** Encodes a path parameter. */
export const seg = (value: string) => encodeURIComponent(value);

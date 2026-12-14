import type { TokenOutput } from "./types";

/** The stored session: short-lived access token + rotating opaque refresh token. */
export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  /** RFC 3339 expiry of the access token. */
  expiresAt: string;
}

export interface TokenStore {
  read(): SessionTokens | null;
  write(tokens: SessionTokens | null): void;
}

export function toSessionTokens(t: TokenOutput): SessionTokens {
  return { accessToken: t.accessToken, refreshToken: t.refreshToken, expiresAt: t.expiresAt };
}

function isSessionTokens(v: unknown): v is SessionTokens {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.accessToken === "string" &&
    typeof o.refreshToken === "string" &&
    typeof o.expiresAt === "string"
  );
}

/**
 * localStorage-backed store, one key per portal (`hr.merchant.session`, `hr.admin.session`), so a
 * merchant session and a platform session never share tokens. All tabs of a portal share it,
 * which lets a refresh done in one tab be picked up by the others.
 */
export function createLocalStorageTokenStore(key: string): TokenStore {
  return {
    read() {
      if (typeof window === "undefined") return null;
      try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return null;
        const parsed: unknown = JSON.parse(raw);
        return isSessionTokens(parsed) ? parsed : null;
      } catch {
        return null;
      }
    },
    write(tokens) {
      if (typeof window === "undefined") return;
      try {
        if (tokens) window.localStorage.setItem(key, JSON.stringify(tokens));
        else window.localStorage.removeItem(key);
      } catch {
        // storage unavailable (private mode): the session lasts for this page only
      }
    },
  };
}

/** In-memory store (tests, SSR). */
export function createMemoryTokenStore(initial: SessionTokens | null = null): TokenStore {
  let value = initial;
  return {
    read: () => value,
    write: (t) => {
      value = t;
    },
  };
}

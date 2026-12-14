/**
 * The Merchant Portal API client: merchant tokens only (`hr.merchant.session`), refresh via
 * POST /auth/refresh. Components never call fetch; they use `api.<resource>.<method>`.
 */
import {
  createApiClient,
  createLocalStorageTokenStore,
  isTenantBlockedError,
  type SessionEndReason,
} from "@hr/api/core";
import { createMerchantApi, MERCHANT_REFRESH_PATH } from "@hr/api/merchant";

export type SessionEvent =
  { type: "expired"; reason: SessionEndReason } | { type: "blocked"; message: string };

const listeners = new Set<(e: SessionEvent) => void>();

/** Subscribe to session-level events (expired session, suspended tenant). Returns unsubscribe. */
export function onSessionEvent(listener: (e: SessionEvent) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit(e: SessionEvent) {
  listeners.forEach((l) => l(e));
}

export const tokenStore = createLocalStorageTokenStore("hr.merchant.session");

export const client = createApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1",
  tokenStore,
  refreshPath: MERCHANT_REFRESH_PATH,
  lockName: "hr-merchant-refresh",
  onSessionExpired: (reason) => emit({ type: "expired", reason }),
  onError: (err) => {
    if (isTenantBlockedError(err)) emit({ type: "blocked", message: err.message });
  },
});

export const api = createMerchantApi(client);

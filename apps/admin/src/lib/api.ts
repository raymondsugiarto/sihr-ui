/**
 * The SaaS Admin API client: platform tokens only (`hr.admin.session`), refresh via
 * POST /platform/auth/refresh. Merchant tokens are never read or sent from this app.
 */
import { createApiClient, createLocalStorageTokenStore, type SessionEndReason } from "@hr/api/core";
import { createPlatformApi, PLATFORM_REFRESH_PATH } from "@hr/api/platform";

const listeners = new Set<(reason: SessionEndReason) => void>();

export function onSessionExpired(listener: (reason: SessionEndReason) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const SESSION_KEY = "hr.admin.session";
export const tokenStore = createLocalStorageTokenStore(SESSION_KEY);

export const client = createApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1",
  tokenStore,
  refreshPath: PLATFORM_REFRESH_PATH,
  lockName: "hr-admin-refresh",
  onSessionExpired: (reason) => listeners.forEach((l) => l(reason)),
});

export const api = createPlatformApi(client);

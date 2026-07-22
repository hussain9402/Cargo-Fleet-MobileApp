import { AUTH_ENDPOINTS } from '../config/env';
import { ApiError, AuthSession } from '../types/auth';
import { clearStoredSession, saveTokens, saveStoredUser } from './sessionStorage';
import { messageFromBody } from '../utils/apiError';
import { devLog, devWarn } from '../utils/devLog';

type TokenHandlers = {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  applyTokens: (accessToken: string, refreshToken: string) => void;
  onSessionExpired: () => void;
};

let handlers: TokenHandlers | null = null;
let refreshPromise: Promise<string | null> | null = null;
let sessionExpiredNotified = false;

/** Wired by AuthProvider so API calls can refresh / force logout. */
export function configureAuthHandlers(next: TokenHandlers | null) {
  handlers = next;
  sessionExpiredNotified = false;
}

export function resetSessionExpiryFlag() {
  sessionExpiredNotified = false;
}

function notifySessionExpired() {
  if (sessionExpiredNotified) return;
  sessionExpiredNotified = true;
  handlers?.onSessionExpired();
}

async function refreshAccessToken(): Promise<string | null> {
  if (!handlers) return null;
  const refreshToken = handlers.getRefreshToken();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(AUTH_ENDPOINTS.refresh, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        const data = (await response.json().catch(() => ({}))) as Partial<AuthSession> & {
          error?: string;
        };
        if (!response.ok || !data.accessToken || !data.refreshToken) {
          throw new ApiError(messageFromBody(data, 'Session expired'), response.status || 401);
        }
        await saveTokens(data.accessToken, data.refreshToken);
        if (data.user) await saveStoredUser(data.user);
        handlers?.applyTokens(data.accessToken, data.refreshToken);
        sessionExpiredNotified = false;
        return data.accessToken;
      } catch (err) {
        devWarn('Token refresh failed', err);
        await clearStoredSession();
        notifySessionExpired();
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

/**
 * Authenticated fetch with one automatic refresh on 401.
 * If refresh fails, clears the session and routes the app to login.
 */
export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const method = options.method ?? 'GET';
  let accessToken = handlers?.getAccessToken() ?? null;

  if (!accessToken) {
    notifySessionExpired();
    throw new ApiError('Not signed in', 401);
  }

  const doFetch = async (token: string) => {
    devLog(`${method} ${url}`);
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers as Record<string, string> | undefined),
      },
    });
  };

  let response = await doFetch(accessToken);

  if (response.status === 401) {
    const nextToken = await refreshAccessToken();
    if (!nextToken) {
      throw new ApiError('Session expired. Please sign in again.', 401);
    }
    accessToken = nextToken;
    response = await doFetch(accessToken);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) {
      await clearStoredSession();
      notifySessionExpired();
      throw new ApiError(
        messageFromBody(data, 'Session expired. Please sign in again.'),
        401,
      );
    }
    if (response.status === 403) {
      throw new ApiError(
        messageFromBody(data, "You don't have permission to do that."),
        403,
      );
    }
    throw new ApiError(messageFromBody(data, 'Request failed'), response.status);
  }

  return data as T;
}

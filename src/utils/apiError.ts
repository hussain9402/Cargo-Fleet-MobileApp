import { ApiError } from '../types/auth';

type ApiErrorBody = {
  error?: string;
  message?: string;
  detail?: string;
};

/** Pull a human-readable message from a typical API JSON body. */
export function messageFromBody(data: unknown, fallback = 'Request failed'): string {
  if (!data || typeof data !== 'object') return fallback;
  const body = data as ApiErrorBody;
  const raw = body.error ?? body.message ?? body.detail;
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  return fallback;
}

/**
 * Map API / auth failures to snackbar-friendly copy.
 * Bare "Unauthorized" / "Forbidden" from the API become clear user guidance.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    const msg = (error.message || '').trim();
    if (error.status === 401) {
      if (msg && !/^unauthorized$/i.test(msg) && !/^request failed$/i.test(msg)) {
        return msg;
      }
      return 'Session expired. Please sign in again.';
    }
    if (error.status === 403) {
      if (msg && !/^forbidden$/i.test(msg) && !/^request failed$/i.test(msg)) {
        return msg;
      }
      return "You don't have permission to do that.";
    }
    if (error.status === 409 && msg) return msg;
    if (error.status === 422 && msg) return msg;
    if (msg && !/^request failed$/i.test(msg)) return msg;
    if (error.status >= 500) return 'Server error. Please try again in a moment.';
    return fallback;
  }

  if (error instanceof TypeError) {
    return 'Unable to reach the server. Check your connection.';
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }

  return fallback;
}

/** True when the failure was already announced as a session expiry. */
export function isSessionAuthError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

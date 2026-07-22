import { AUTH_ENDPOINTS } from '../config/env';
import { ApiError, AuthResponse, AuthSession, AuthUser, UserRole } from '../types/auth';
import { apiFetch } from './apiClient';
import { messageFromBody } from '../utils/apiError';
import { devLog, devWarn } from '../utils/devLog';
import {
  clearStoredSession,
  getStoredTokens,
  hasCompletedOnboarding,
  loadStoredUser,
  saveStoredUser,
  saveTokens,
  setOnboardingComplete,
  verifyStoredSession,
} from './sessionStorage';

async function parseResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    let fallback = 'Request failed';
    if (response.status === 401) fallback = 'Authentication failed. Please try again.';
    if (response.status === 403) fallback = "You don't have permission to do that.";
    if (response.status === 409) fallback = 'This account already exists';
    if (response.status >= 500) fallback = 'Server error. Please try again.';
    throw new ApiError(messageFromBody(data, fallback), response.status);
  }
  return data as T;
}

async function authFetch<T>(
  url: string,
  options: RequestInit = {},
  accessToken?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  devLog(`${options.method ?? 'GET'} ${url}`);

  const response = await fetch(url, {
    ...options,
    headers,
  });

  return parseResponse<T>(response);
}

export async function saveSession(session: AuthSession) {
  await saveTokens(session.accessToken, session.refreshToken);
  await saveStoredUser(session.user);
  await verifyStoredSession(session.accessToken, session.refreshToken);
}

export async function clearSession() {
  await clearStoredSession();
}

export { getStoredTokens, hasCompletedOnboarding, loadStoredUser, setOnboardingComplete };

export async function register(input: {
  email: string;
  password: string;
  fullName: string;
}): Promise<AuthSession> {
  const data = await authFetch<AuthResponse>(AUTH_ENDPOINTS.register, {
    method: 'POST',
    body: JSON.stringify(input),
  });

  await saveSession(data);
  return data;
}

export async function startCompanySignup(input: {
  email: string;
  password: string;
  fullName: string;
  companyName: string;
}) {
  return authFetch<{ message: string; email: string }>(AUTH_ENDPOINTS.registerStart, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function verifyCompanySignup(input: {
  email: string;
  code: string;
}): Promise<AuthSession> {
  const data = await authFetch<AuthResponse>(AUTH_ENDPOINTS.registerVerify, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await saveSession(data);
  return data;
}

export async function resendCompanySignupOtp(email: string) {
  return authFetch<{ message: string; email: string }>(AUTH_ENDPOINTS.registerResend, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function login(input: { email: string; password: string }): Promise<AuthSession> {
  const data = await authFetch<AuthResponse>(AUTH_ENDPOINTS.login, {
    method: 'POST',
    body: JSON.stringify(input),
  });

  await saveSession(data);
  return data;
}

export async function logout(refreshToken: string | null) {
  if (refreshToken) {
    try {
      await authFetch(AUTH_ENDPOINTS.logout, {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
    } catch (error) {
      devWarn('Logout request failed', error);
    }
  }

  await clearSession();
}

export async function refreshSession(refreshToken: string): Promise<AuthSession> {
  const data = await authFetch<AuthResponse>(AUTH_ENDPOINTS.refresh, {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });

  await saveSession(data);
  return data;
}

export async function fetchMe(_accessToken?: string): Promise<AuthUser> {
  const data = await apiFetch<{ user: AuthUser }>(AUTH_ENDPOINTS.me, { method: 'GET' });
  return data.user;
}

export async function updateRole(_accessToken: string, role: UserRole): Promise<AuthUser> {
  const data = await apiFetch<{ user: AuthUser }>(AUTH_ENDPOINTS.me, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  });

  await saveStoredUser(data.user);
  return data.user;
}

export async function updateProfile(
  _accessToken: string,
  input: { name?: string; currentPassword?: string; newPassword?: string },
): Promise<AuthUser> {
  const data = await apiFetch<{ user: AuthUser }>(AUTH_ENDPOINTS.account, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  await saveStoredUser(data.user);
  return data.user;
}

export async function forgotPassword(email: string) {
  return authFetch<{ message: string }>(AUTH_ENDPOINTS.forgotPassword, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(input: { email: string; code: string; password: string }) {
  return authFetch<{ message: string }>(AUTH_ENDPOINTS.resetPassword, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function googleLogin(idToken: string): Promise<AuthSession> {
  const data = await authFetch<AuthResponse>(AUTH_ENDPOINTS.google, {
    method: 'POST',
    body: JSON.stringify({ idToken }),
  });

  await saveSession(data);
  return data;
}

export async function restoreSession(): Promise<AuthSession | null> {
  const { accessToken, refreshToken } = await getStoredTokens();
  const cachedUser = await loadStoredUser();

  if (!accessToken || !refreshToken) {
    devLog('No stored session tokens found');
    return null;
  }

  // Bootstrap restore uses raw fetch (AuthProvider handlers not wired yet).
  try {
    const response = await fetch(AUTH_ENDPOINTS.me, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (response.ok) {
      const data = (await response.json()) as { user: AuthUser };
      await saveStoredUser(data.user);
      devLog('Session restored from server');
      return { user: data.user, accessToken, refreshToken };
    }
    if (response.status === 401) {
      try {
        const session = await refreshSession(refreshToken);
        devLog('Session refreshed with stored refresh token');
        return session;
      } catch (refreshError) {
        devWarn('Stored session expired', refreshError);
        await clearSession();
        return null;
      }
    }
    throw new ApiError('Unable to restore session', response.status);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await clearSession();
      return null;
    }

    if (cachedUser) {
      devWarn('Using cached session while server is unreachable');
      return { user: cachedUser, accessToken, refreshToken };
    }

    devWarn('Session restore failed', error);
    return null;
  }
}

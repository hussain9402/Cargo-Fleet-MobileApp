import * as SecureStore from 'expo-secure-store';
import type { AuthUser } from '../types/auth';
import { devLog, devWarn } from '../utils/devLog';

export const ACCESS_TOKEN_KEY = 'cargo_access_token';
export const REFRESH_TOKEN_KEY = 'cargo_refresh_token';
export const USER_KEY = 'cargo_user';
export const ONBOARDING_KEY = 'cargo_onboarding_complete';

/** Dev-only fallback when SecureStore is unavailable (no native rebuild needed). */
const memoryStore = new Map<string, string>();

let secureStoreAvailable: boolean | null = null;

async function isSecureStoreAvailable() {
  if (secureStoreAvailable === null) {
    try {
      secureStoreAvailable = await SecureStore.isAvailableAsync();
    } catch {
      secureStoreAvailable = false;
    }
  }
  return secureStoreAvailable;
}

async function setItem(key: string, value: string) {
  if (await isSecureStoreAvailable()) {
    try {
      await SecureStore.setItemAsync(key, value);
      memoryStore.delete(key);
      return;
    } catch (error) {
      devWarn(`SecureStore set failed for ${key}`, error);
    }
  }

  memoryStore.set(key, value);
  devWarn(`Using in-memory session storage for ${key} (rebuild app for persistent SecureStore)`);
}

async function getItem(key: string) {
  if (await isSecureStoreAvailable()) {
    try {
      const secureValue = await SecureStore.getItemAsync(key);
      if (secureValue !== null) {
        return secureValue;
      }
    } catch (error) {
      devWarn(`SecureStore get failed for ${key}`, error);
    }
  }

  return memoryStore.get(key) ?? null;
}

async function deleteItem(key: string) {
  memoryStore.delete(key);

  if (!(await isSecureStoreAvailable())) {
    return;
  }

  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Missing keys are fine.
  }
}

export async function saveTokens(accessToken: string, refreshToken: string) {
  await setItem(ACCESS_TOKEN_KEY, accessToken);
  await setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export async function saveStoredUser(user: AuthUser) {
  await setItem(USER_KEY, JSON.stringify(user));
}

export async function loadStoredUser(): Promise<AuthUser | null> {
  const raw = await getItem(USER_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export async function getStoredTokens() {
  const [accessToken, refreshToken] = await Promise.all([
    getItem(ACCESS_TOKEN_KEY),
    getItem(REFRESH_TOKEN_KEY),
  ]);

  return { accessToken, refreshToken };
}

export async function clearStoredSession() {
  await Promise.all([
    deleteItem(ACCESS_TOKEN_KEY),
    deleteItem(REFRESH_TOKEN_KEY),
    deleteItem(USER_KEY),
  ]);
}

export async function setOnboardingComplete() {
  await setItem(ONBOARDING_KEY, 'true');
}

export async function hasCompletedOnboarding() {
  const value = await getItem(ONBOARDING_KEY);
  return value === 'true';
}

export async function verifyStoredSession(accessToken: string, refreshToken: string) {
  const stored = await getStoredTokens();
  if (stored.accessToken !== accessToken || stored.refreshToken !== refreshToken) {
    devWarn('Session tokens were not persisted correctly after save');
    return false;
  }

  devLog('Session saved to device storage');
  return true;
}

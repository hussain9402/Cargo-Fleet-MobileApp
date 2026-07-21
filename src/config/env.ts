import Constants from 'expo-constants';
import { Platform } from 'react-native';

function getDevApiUrl() {
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000';
  }
  return 'http://localhost:3000';
}

const configuredUrl =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiUrl as string | undefined);

export const API_URL = configuredUrl || getDevApiUrl();

export const AUTH_ENDPOINTS = {
  register: `${API_URL}/api/v1/auth/register`,
  registerStart: `${API_URL}/api/v1/auth/register/start`,
  registerVerify: `${API_URL}/api/v1/auth/register/verify`,
  registerResend: `${API_URL}/api/v1/auth/register/resend`,
  login: `${API_URL}/api/v1/auth/login`,
  logout: `${API_URL}/api/v1/auth/logout`,
  refresh: `${API_URL}/api/v1/auth/refresh`,
  me: `${API_URL}/api/v1/auth/me`,
  seed: `${API_URL}/api/v1/auth/seed`,
  forgotPassword: `${API_URL}/api/v1/auth/forgot-password`,
  resetPassword: `${API_URL}/api/v1/auth/reset-password`,
  google: `${API_URL}/api/v1/auth/google`,
  account: `${API_URL}/api/v1/account`,
} as const;

export const API_ENDPOINTS = {
  dashboard: `${API_URL}/api/v1/dashboard`,
  vehicles: `${API_URL}/api/v1/vehicles`,
  drivers: `${API_URL}/api/v1/drivers`,
  trips: `${API_URL}/api/v1/trips`,
  companies: `${API_URL}/api/v1/companies`,
  audit: `${API_URL}/api/v1/audit`,
  tracking: `${API_URL}/api/v1/tracking`,
} as const;

export const GOOGLE_AUTH = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '',
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || '',
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '',
};

export const isGoogleConfigured = Boolean(
  GOOGLE_AUTH.webClientId && (GOOGLE_AUTH.androidClientId || GOOGLE_AUTH.iosClientId),
);

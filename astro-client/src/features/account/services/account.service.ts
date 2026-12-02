import { apiClient } from '@/services/api/api-client';
import type {
  AccountPreferencesDto,
  ConnectedIdentityAccount,
  ResendEmailVerificationData,
} from '@/services/api/contracts';
import { THEME_STORAGE_KEY } from '@/lib/constants/theme';
import type { ApiClientError } from '@/types/api.types';
import type { ApplicationUser, UpdateUserProfilePayload } from '@/types/user.types';

export const DEFAULT_ACCOUNT_PREFERENCES: AccountPreferencesDto = {
  theme: 'system',
  language: 'en',
  securityAlertsEmail: true,
  loginNotifications: true,
  compactLayout: false,
};

export function parseApiFailure(error: unknown): {
  message: string;
  isMissingEndpoint: boolean;
  isRateLimited: boolean;
} {
  if (error && typeof error === 'object' && 'statusCode' in error) {
    const apiErr = error as ApiClientError;
    if (apiErr.statusCode === 404 || apiErr.statusCode === 501) {
      return {
        message: apiErr.message,
        isMissingEndpoint: true,
        isRateLimited: false,
      };
    }
    if (apiErr.statusCode === 429) {
      return {
        message: apiErr.message,
        isMissingEndpoint: false,
        isRateLimited: true,
      };
    }
    return {
      message: apiErr.message || 'API operation failed.',
      isMissingEndpoint: false,
      isRateLimited: false,
    };
  }

  return {
    message: 'Unable to communicate with the backend API service.',
    isMissingEndpoint: false,
    isRateLimited: false,
  };
}

export async function fetchBackendProfile(): Promise<ApplicationUser> {
  const response = await apiClient.getCurrentUser();
  return response.data;
}

export async function updateBackendProfile(
  payload: UpdateUserProfilePayload,
): Promise<ApplicationUser> {
  const response = await apiClient.updateCurrentUser(payload);
  return response.data;
}

export async function triggerVerificationEmailResend(): Promise<ResendEmailVerificationData> {
  const response = await apiClient.resendEmailVerification();
  return response.data;
}

export async function fetchConnectedAccountsList(): Promise<ConnectedIdentityAccount[]> {
  const response = await apiClient.getConnectedAccounts();
  return response.data.accounts;
}

export async function fetchAccountPreferencesFromBackend(): Promise<AccountPreferencesDto> {
  const response = await apiClient.getAccountPreferences();
  return response.data;
}

export async function saveAccountPreferencesToBackend(
  payload: Partial<Omit<AccountPreferencesDto, 'updatedAt'>>,
): Promise<AccountPreferencesDto> {
  const response = await apiClient.updateAccountPreferences(payload);
  return response.data;
}

export function applyThemePreference(theme: 'light' | 'dark' | 'system'): void {
  if (typeof window === 'undefined') return;
  try {
    if (theme === 'system') {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.classList.toggle('dark', prefersDark);
    } else {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
  } catch {
    // Ignore storage access restrictions
  }
}

export function readStoredThemePreference(): 'light' | 'dark' | 'system' {
  if (typeof window === 'undefined') return 'system';
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'light' || val === 'dark') return val;
    return 'system';
  } catch {
    return 'system';
  }
}

export function derivePrimaryProviderFromSub(sub: string | null): {
  provider: string;
  connectionLabel: string;
  isSocial: boolean;
} | null {
  if (!sub || !sub.includes('|')) return null;
  const prefix = sub.split('|')[0] ?? '';

  if (prefix === 'google-oauth2') {
    return { provider: 'google-oauth2', connectionLabel: 'Google', isSocial: true };
  }
  if (prefix === 'github') {
    return { provider: 'github', connectionLabel: 'GitHub', isSocial: true };
  }
  if (prefix === 'windowslive' || prefix === 'waad') {
    return { provider: prefix, connectionLabel: 'Microsoft', isSocial: true };
  }
  if (prefix === 'apple') {
    return { provider: 'apple', connectionLabel: 'Apple', isSocial: true };
  }
  if (prefix === 'facebook') {
    return { provider: 'facebook', connectionLabel: 'Facebook', isSocial: true };
  }
  if (prefix === 'auth0') {
    return { provider: 'auth0', connectionLabel: 'Auth0 Database / Passkey', isSocial: false };
  }

  return { provider: prefix, connectionLabel: prefix, isSocial: false };
}

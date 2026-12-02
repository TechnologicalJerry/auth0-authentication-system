import { createContext } from 'react';
import type { AppAuthContextValue } from '../types/auth.types';
import { AUTH_ERROR_CODES, AUTH_ERROR_MESSAGES } from '../constants/auth.constants';

const defaultContextValue: AppAuthContextValue = {
  isAuthenticated: false,
  isLoading: false,
  isConfigured: false,
  user: null,
  error: null,
  mfaClient: null,
  passkeyClient: null,
  myAccountClient: null,
  login: async () => {
    throw new Error(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.INVALID_CONFIGURATION]);
  },
  loginWithConnection: async () => {
    throw new Error(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.INVALID_CONFIGURATION]);
  },
  signup: async () => {
    throw new Error(AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.INVALID_CONFIGURATION]);
  },
  logout: async () => {},
  getAccessToken: async () => null,
  getAccessTokenSilently: async () => null,
  clearError: () => {},
};

export const AppAuthContext = createContext<AppAuthContextValue>(defaultContextValue);

import type {
  GetTokenSilentlyOptions,
  MfaApiClient,
  MyAccountApiClient,
  PasskeyApiClient,
} from '@auth0/auth0-react';
import type { AuthErrorCode } from '../constants/auth.constants';

export interface Auth0UserProfile {
  sub: string;
  name: string | null;
  givenName: string | null;
  familyName: string | null;
  nickname: string | null;
  email: string | null;
  emailVerified: boolean;
  picture: string | null;
  updatedAt: string | null;
}

export interface AuthErrorInfo {
  code: AuthErrorCode;
  message: string;
  requiresReauth: boolean;
}

export interface RedirectAuthOptions {
  returnTo?: string;
}

export interface LogoutActionOptions {
  returnTo?: string;
}

export interface AppAuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  isConfigured: boolean;
  user: Auth0UserProfile | null;
  error: AuthErrorInfo | null;
  mfaClient: MfaApiClient | null;
  passkeyClient: PasskeyApiClient | null;
  myAccountClient: MyAccountApiClient | null;
  login: (options?: RedirectAuthOptions) => Promise<void>;
  loginWithConnection: (connection: string, options?: RedirectAuthOptions) => Promise<void>;
  signup: (options?: RedirectAuthOptions) => Promise<void>;
  logout: (options?: LogoutActionOptions) => Promise<void>;
  getAccessToken: (options?: GetTokenSilentlyOptions) => Promise<string | null>;
  getAccessTokenSilently: (options?: GetTokenSilentlyOptions) => Promise<string | null>;
  clearError: () => void;
}

export interface CurrentUserState {
  user: Auth0UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  displayName: string;
  initials: string;
  email: string | null;
  emailVerified: boolean;
  picture: string | null;
  sub: string | null;
}

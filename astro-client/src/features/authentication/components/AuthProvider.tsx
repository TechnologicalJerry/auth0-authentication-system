import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Auth0Provider,
  useAuth0,
  type AppState,
  type GetTokenSilentlyOptions,
} from '@auth0/auth0-react';
import { appConfig } from '@/lib/config/app.config';
import { apiClient } from '@/services/api/api-client';
import { AUTH_ERROR_CODES, AUTH0_SCOPES } from '../constants/auth.constants';
import { AppAuthContext } from '../context/auth-context';
import {
  checkAuth0Configuration,
  getSafeLogoutUrl,
  mapAuthError,
  normalizeAuth0User,
  sanitizeReturnTo,
  storePendingReturnTo,
} from '../services/auth0.service';
import type {
  AppAuthContextValue,
  AuthErrorInfo,
  LogoutActionOptions,
  RedirectAuthOptions,
} from '../types/auth.types';

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Bridges official @auth0/auth0-react SDK context into our strongly-typed AppAuthContext
 * without duplicating authentication state.
 */
function ConfiguredAuthBridge({ children }: AuthProviderProps) {
  const {
    isAuthenticated,
    isLoading,
    user,
    error: sdkError,
    mfa,
    passkey,
    myAccount,
    loginWithRedirect,
    logout: auth0Logout,
    getAccessTokenSilently: sdkGetTokenSilently,
  } = useAuth0();

  const [actionError, setActionError] = useState<AuthErrorInfo | null>(null);

  const normalizedUser = useMemo(() => normalizeAuth0User(user), [user]);

  const resolvedError = useMemo(() => {
    if (actionError) return actionError;
    if (sdkError) return mapAuthError(sdkError, AUTH_ERROR_CODES.OAUTH_ERROR);
    return null;
  }, [actionError, sdkError]);

  const clearError = useCallback(() => {
    setActionError(null);
  }, []);

  const getAccessTokenSilently = useCallback(
    async (options?: GetTokenSilentlyOptions): Promise<string | null> => {
      try {
        const token = await sdkGetTokenSilently({
          ...options,
          authorizationParams: {
            audience: appConfig.auth0.audience,
            scope: AUTH0_SCOPES,
            ...options?.authorizationParams,
          },
        });
        return token || null;
      } catch (err) {
        const mapped = mapAuthError(err, AUTH_ERROR_CODES.TOKEN_RETRIEVAL_FAILED);
        setActionError(mapped);
        return null;
      }
    },
    [sdkGetTokenSilently],
  );

  // Register in-memory token provider on centralized ApiClient
  useEffect(() => {
    apiClient.setTokenProvider(() => getAccessTokenSilently());
    return () => {
      apiClient.setTokenProvider(null);
    };
  }, [getAccessTokenSilently]);

  const login = useCallback(
    async (options?: RedirectAuthOptions) => {
      setActionError(null);
      const safeReturnTo = sanitizeReturnTo(options?.returnTo);
      try {
        await loginWithRedirect({
          appState: { returnTo: safeReturnTo },
          authorizationParams: {
            redirect_uri: appConfig.auth0.redirectUri,
            audience: appConfig.auth0.audience,
            scope: AUTH0_SCOPES,
          },
        });
      } catch (err) {
        setActionError(mapAuthError(err, AUTH_ERROR_CODES.OAUTH_ERROR));
      }
    },
    [loginWithRedirect],
  );

  const loginWithConnection = useCallback(
    async (connection: string, options?: RedirectAuthOptions) => {
      setActionError(null);
      const trimmedConnection = connection.trim();
      if (!trimmedConnection) {
        setActionError(
          mapAuthError({ code: 'invalid_configuration' }, AUTH_ERROR_CODES.INVALID_CONFIGURATION),
        );
        return;
      }

      const safeReturnTo = sanitizeReturnTo(options?.returnTo);
      try {
        await loginWithRedirect({
          appState: { returnTo: safeReturnTo },
          authorizationParams: {
            connection: trimmedConnection,
            redirect_uri: appConfig.auth0.redirectUri,
            audience: appConfig.auth0.audience,
            scope: AUTH0_SCOPES,
          },
        });
      } catch (err) {
        setActionError(mapAuthError(err, AUTH_ERROR_CODES.OAUTH_ERROR));
      }
    },
    [loginWithRedirect],
  );

  const signup = useCallback(
    async (options?: RedirectAuthOptions) => {
      setActionError(null);
      const safeReturnTo = sanitizeReturnTo(options?.returnTo);
      try {
        await loginWithRedirect({
          appState: { returnTo: safeReturnTo },
          authorizationParams: {
            screen_hint: 'signup',
            redirect_uri: appConfig.auth0.redirectUri,
            audience: appConfig.auth0.audience,
            scope: AUTH0_SCOPES,
          },
        });
      } catch (err) {
        setActionError(mapAuthError(err, AUTH_ERROR_CODES.OAUTH_ERROR));
      }
    },
    [loginWithRedirect],
  );

  const logout = useCallback(
    async (options?: LogoutActionOptions) => {
      setActionError(null);
      try {
        await auth0Logout({
          logoutParams: {
            returnTo: getSafeLogoutUrl(options?.returnTo),
          },
        });
      } catch (err) {
        setActionError(mapAuthError(err, AUTH_ERROR_CODES.LOGOUT_FAILED));
      }
    },
    [auth0Logout],
  );

  const value = useMemo<AppAuthContextValue>(
    () => ({
      isAuthenticated,
      isLoading,
      isConfigured: true,
      user: normalizedUser,
      error: resolvedError,
      mfaClient: mfa,
      passkeyClient: passkey,
      myAccountClient: myAccount,
      login,
      loginWithConnection,
      signup,
      logout,
      getAccessToken: getAccessTokenSilently,
      getAccessTokenSilently,
      clearError,
    }),
    [
      isAuthenticated,
      isLoading,
      normalizedUser,
      resolvedError,
      mfa,
      passkey,
      myAccount,
      login,
      loginWithConnection,
      signup,
      logout,
      getAccessTokenSilently,
      clearError,
    ],
  );

  return <AppAuthContext.Provider value={value}>{children}</AppAuthContext.Provider>;
}

/**
 * Fallback bridge rendered when Auth0 environment variables are still placeholders.
 */
function UnconfiguredAuthBridge({ children }: AuthProviderProps) {
  const [error, setError] = useState<AuthErrorInfo | null>(null);

  const reportUnconfigured = useCallback(async () => {
    setError(
      mapAuthError(
        { code: 'invalid_configuration' },
        AUTH_ERROR_CODES.INVALID_CONFIGURATION,
      ),
    );
  }, []);

  const value = useMemo<AppAuthContextValue>(
    () => ({
      isAuthenticated: false,
      isLoading: false,
      isConfigured: false,
      user: null,
      error,
      mfaClient: null,
      passkeyClient: null,
      myAccountClient: null,
      login: reportUnconfigured,
      loginWithConnection: async () => reportUnconfigured(),
      signup: reportUnconfigured,
      logout: async () => {},
      getAccessToken: async () => null,
      getAccessTokenSilently: async () => null,
      clearError: () => setError(null),
    }),
    [error, reportUnconfigured],
  );

  return <AppAuthContext.Provider value={value}>{children}</AppAuthContext.Provider>;
}

/**
 * Single top-level Auth0 Provider boundary for interactive Astro React islands.
 * Guards against Astro SSR execution and prevents multiple Auth0Provider instances.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [mounted, setMounted] = useState(false);
  const configStatus = checkAuth0Configuration();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleRedirectCallback = useCallback((appState?: AppState) => {
    const safeDestination = sanitizeReturnTo(appState?.returnTo);
    storePendingReturnTo(safeDestination);

    if (typeof window !== 'undefined') {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  if (!mounted) {
    const preHydrationValue: AppAuthContextValue = {
      isAuthenticated: false,
      isLoading: configStatus.valid,
      isConfigured: configStatus.valid,
      user: null,
      error: null,
      mfaClient: null,
      passkeyClient: null,
      myAccountClient: null,
      login: async () => {},
      loginWithConnection: async () => {},
      signup: async () => {},
      logout: async () => {},
      getAccessToken: async () => null,
      getAccessTokenSilently: async () => null,
      clearError: () => {},
    };
    return <AppAuthContext.Provider value={preHydrationValue}>{children}</AppAuthContext.Provider>;
  }

  if (!configStatus.valid) {
    return <UnconfiguredAuthBridge>{children}</UnconfiguredAuthBridge>;
  }

  return (
    <Auth0Provider
      domain={appConfig.auth0.domain}
      clientId={appConfig.auth0.clientId}
      cacheLocation="memory"
      useRefreshTokens={appConfig.auth0.useRefreshTokens}
      authorizationParams={{
        redirect_uri: appConfig.auth0.redirectUri,
        audience: appConfig.auth0.audience,
        scope: AUTH0_SCOPES,
      }}
      onRedirectCallback={handleRedirectCallback}
    >
      <ConfiguredAuthBridge>{children}</ConfiguredAuthBridge>
    </Auth0Provider>
  );
}

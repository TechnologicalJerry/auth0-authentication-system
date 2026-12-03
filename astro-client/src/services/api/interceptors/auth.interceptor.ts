import { BackendApiError } from '@/services/api/api-error';

export type TokenProvider = () => Promise<string>;

export type AuthFailureEvent = {
  statusCode: 401 | 403;
  path: string;
  errorCode: string;
  message: string;
};

export type AuthFailureListener = (event: AuthFailureEvent) => void;

/**
 * Centralized API authentication interceptor.
 *
 * Security guarantees:
 * - Resolves access tokens exclusively via an in-memory TokenProvider registered by AuthProvider.
 * - Never persists tokens in localStorage, sessionStorage, or cookies.
 * - Never logs raw JWTs or Authorization headers.
 * - Does not retry failed 401/403 requests automatically to avoid infinite loops.
 */
export class ApiAuthInterceptor {
  private tokenProvider: TokenProvider | null = null;
  private failureListeners = new Set<AuthFailureListener>();

  public setTokenProvider(provider: TokenProvider | null): void {
    this.tokenProvider = provider;
  }

  public hasTokenProvider(): boolean {
    return this.tokenProvider !== null;
  }

  public subscribeAuthFailures(listener: AuthFailureListener): () => void {
    this.failureListeners.add(listener);
    return () => {
      this.failureListeners.delete(listener);
    };
  }

  /**
   * Attaches the Auth0 Bearer access token when requiresAuth is enabled.
   * Rejects immediately with 401 if no in-memory provider or token is available.
   */
  public async attachAuthHeaders(
    headers: Headers,
    requiresAuth: boolean,
    path: string,
  ): Promise<void> {
    if (!requiresAuth) {
      return;
    }

    if (!this.tokenProvider) {
      const error = new BackendApiError({
        statusCode: 401,
        errorCode: 'AUTH_PROVIDER_UNREADY',
        message: 'Authentication session is not ready yet. Please wait or sign in.',
        path,
      });
      this.emitFailure({
        statusCode: 401,
        path,
        errorCode: error.errorCode,
        message: error.message,
      });
      throw error;
    }

    let token: string;
    try {
      token = await this.tokenProvider();
    } catch {
      const error = new BackendApiError({
        statusCode: 401,
        errorCode: 'TOKEN_ACQUISITION_FAILED',
        message: 'Unable to acquire a valid access token silently. Please sign in again.',
        path,
      });
      this.emitFailure({
        statusCode: 401,
        path,
        errorCode: error.errorCode,
        message: error.message,
      });
      throw error;
    }

    if (!token || !token.trim()) {
      const error = new BackendApiError({
        statusCode: 401,
        errorCode: 'EMPTY_ACCESS_TOKEN',
        message: 'Received an empty Auth0 access token.',
        path,
      });
      this.emitFailure({
        statusCode: 401,
        path,
        errorCode: error.errorCode,
        message: error.message,
      });
      throw error;
    }

    headers.set('Authorization', `Bearer ${token}`);
  }

  /**
   * Notifies listeners on backend 401/403 responses without mutating tokens or retrying.
   */
  public notifyBackendAuthFailure(error: BackendApiError, path: string): void {
    if (error.statusCode === 401 || error.statusCode === 403) {
      this.emitFailure({
        statusCode: error.statusCode,
        path,
        errorCode: error.errorCode,
        message: error.message,
      });
    }
  }

  private emitFailure(event: AuthFailureEvent): void {
    for (const listener of this.failureListeners) {
      try {
        listener(event);
      } catch {
        // Isolate subscriber errors from HTTP error propagation
      }
    }
  }
}

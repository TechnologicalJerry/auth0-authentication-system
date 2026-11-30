import { appConfig } from '../../lib/config/app.config';
import type {
  ApiClientError,
  ApiRequestOptions,
  ApiSuccessResponse,
} from '../../types/api.types';
import type { TokenProvider } from '../../types/auth.types';
import type {
  GetAuthMeResponse,
  GetAuthPermissionsResponse,
  GetCurrentUserResponse,
  UpdateCurrentUserRequest,
  UpdateCurrentUserResponse,
} from './contracts';
import { API_ENDPOINTS } from './endpoints';

/**
 * Centralized API Client Foundation (Phase 1 Blueprint).
 *
 * Security & Architecture Notes:
 * - Tokens are retrieved dynamically via an in-memory TokenProvider registered in Phase 2
 *   (backed by Auth0 React SDK `getAccessTokenSilently`), never read from localStorage.
 * - Actual HTTP requests are deferred until Phase 2 & Phase 3 integration.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private tokenProvider: TokenProvider | null = null;

  constructor(baseUrl: string = appConfig.api.baseUrl) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  /**
   * Registers an in-memory Auth0 token resolver in Phase 2.
   */
  public setTokenProvider(provider: TokenProvider | null): void {
    this.tokenProvider = provider;
  }

  /**
   * Resolves a full API URL cleanly without duplicate slashes.
   */
  public buildUrl(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${normalizedPath}`);

    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      }
    }

    return url.toString();
  }

  /**
   * Prepares standard request headers including optional Authorization Bearer injection.
   */
  public async buildHeaders(options: ApiRequestOptions = {}): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
      ...options.headers,
    };

    if (options.requiresAuth !== false && this.tokenProvider) {
      const token = await this.tokenProvider();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    return headers;
  }

  /**
   * Phase 1 boundary: actual network transport is intentionally disabled until Phase 2.
   */
  public async request<T>(
    path: string,
    options: ApiRequestOptions = {},
  ): Promise<ApiSuccessResponse<T>> {
    const targetUrl = this.buildUrl(path, options.query);
    const error = new Error(
      `API request to "${targetUrl}" skipped: backend HTTP integration begins in Phase 2.`,
    ) as ApiClientError;
    error.name = 'ApiClientNotInitializedError';
    error.statusCode = 501;
    error.errorCode = 'PHASE_1_PLACEHOLDER';
    throw error;
  }

  public getAuthMe(): Promise<GetAuthMeResponse> {
    return this.request(API_ENDPOINTS.AUTH.ME, { method: 'GET', requiresAuth: true });
  }

  public getAuthPermissions(): Promise<GetAuthPermissionsResponse> {
    return this.request(API_ENDPOINTS.AUTH.PERMISSIONS, { method: 'GET', requiresAuth: true });
  }

  public getCurrentUser(): Promise<GetCurrentUserResponse> {
    return this.request(API_ENDPOINTS.USERS.ME, { method: 'GET', requiresAuth: true });
  }

  public updateCurrentUser(payload: UpdateCurrentUserRequest): Promise<UpdateCurrentUserResponse> {
    return this.request(API_ENDPOINTS.USERS.UPDATE_ME, {
      method: 'PATCH',
      body: payload,
      requiresAuth: true,
    });
  }
}

export const apiClient = new ApiClient();

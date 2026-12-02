import { z } from 'zod';
import { appConfig } from '../../lib/config/app.config';
import { applicationUserSchema } from '../../lib/validation/profile.schema';
import type {
  ApiClientError,
  ApiErrorResponse,
  ApiRequestOptions,
  ApiSuccessResponse,
} from '../../types/api.types';
import type { TokenProvider } from '../../types/auth.types';
import type {
  AccountPreferencesDto,
  GetAccountPreferencesResponse,
  GetAuthMeResponse,
  GetAuthPermissionsResponse,
  GetConnectedAccountsResponse,
  GetCurrentUserResponse,
  ResendEmailVerificationResponse,
  UpdateAccountPreferencesRequest,
  UpdateAccountPreferencesResponse,
  UpdateCurrentUserRequest,
  UpdateCurrentUserResponse,
} from './contracts';
import { API_ENDPOINTS } from './endpoints';

const apiSuccessEnvelopeSchema = <T extends z.ZodType>(dataSchema: T) =>
  z.object({
    success: z.literal(true),
    statusCode: z.number().optional(),
    message: z.string(),
    data: dataSchema,
    timestamp: z.string(),
  });

/**
 * Centralized HTTP API client powered by fetch and in-memory Auth0 tokens.
 * Handles timeouts, rate-limit Retry-After hints, Zod validation, and safe error normalization.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private tokenProvider: TokenProvider | null = null;

  constructor(baseUrl: string = appConfig.api.baseUrl) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  public setTokenProvider(provider: TokenProvider | null): void {
    this.tokenProvider = provider;
  }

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

  private createClientError(
    message: string,
    statusCode: number,
    errorCode: string,
    details?: unknown,
  ): ApiClientError {
    const error = new Error(message) as ApiClientError;
    error.name = 'ApiClientError';
    error.statusCode = statusCode;
    error.errorCode = errorCode;
    error.details = details;
    return error;
  }

  public async request<T>(
    path: string,
    options: ApiRequestOptions = {},
    responseDataSchema?: z.ZodType<T>,
  ): Promise<ApiSuccessResponse<T>> {
    const targetUrl = this.buildUrl(path, options.query);
    const headers = await this.buildHeaders(options);

    if (options.requiresAuth !== false && !headers['Authorization']) {
      throw this.createClientError(
        'An active authentication token is required for this request.',
        401,
        'AUTHENTICATION_REQUIRED',
      );
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), appConfig.api.timeoutMs);

    try {
      const response = await fetch(targetUrl, {
        method: options.method ?? 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: options.signal ?? controller.signal,
      });

      const contentType = response.headers.get('content-type') ?? '';
      const rawBody = contentType.includes('application/json')
        ? ((await response.json()) as unknown)
        : null;

      if (!response.ok) {
        const retryAfter = response.headers.get('retry-after');
        const errPayload = rawBody as Partial<ApiErrorResponse> | null;
        const code =
          errPayload?.errorCode ??
          errPayload?.error?.code ??
          (response.status === 429
            ? 'RATE_LIMIT_EXCEEDED'
            : response.status === 404
              ? 'ENDPOINT_UNAVAILABLE'
              : 'API_REQUEST_FAILED');

        const message =
          response.status === 429
            ? `Too many requests. Please retry${retryAfter ? ` after ${retryAfter}s` : ' shortly'}.`
            : errPayload?.message || `Request failed with status ${response.status}.`;

        throw this.createClientError(message, response.status, code, {
          retryAfter,
          details: errPayload?.errors ?? errPayload?.error?.details,
        });
      }

      if (!rawBody || typeof rawBody !== 'object') {
        throw this.createClientError(
          'Invalid API response format received from server.',
          response.status,
          'INVALID_API_RESPONSE',
        );
      }

      if (responseDataSchema) {
        const parsed = apiSuccessEnvelopeSchema(responseDataSchema).safeParse(rawBody);
        if (!parsed.success) {
          throw this.createClientError(
            'API response validation failed against expected contract.',
            502,
            'RESPONSE_VALIDATION_ERROR',
            parsed.error.issues,
          );
        }
        return parsed.data as ApiSuccessResponse<T>;
      }

      return rawBody as ApiSuccessResponse<T>;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw this.createClientError(
          'The API request timed out. Please check backend availability.',
          408,
          'REQUEST_TIMEOUT',
        );
      }
      if (error instanceof Error && error.name === 'ApiClientError') {
        throw error;
      }
      throw this.createClientError(
        'Network error communicating with backend API service.',
        0,
        'NETWORK_ERROR',
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  public getAuthMe(): Promise<GetAuthMeResponse> {
    return this.request(API_ENDPOINTS.AUTH.ME, { method: 'GET', requiresAuth: true });
  }

  public getAuthPermissions(): Promise<GetAuthPermissionsResponse> {
    return this.request(API_ENDPOINTS.AUTH.PERMISSIONS, { method: 'GET', requiresAuth: true });
  }

  public getCurrentUser(): Promise<GetCurrentUserResponse> {
    return this.request(
      API_ENDPOINTS.USERS.ME,
      { method: 'GET', requiresAuth: true },
      applicationUserSchema,
    );
  }

  public updateCurrentUser(payload: UpdateCurrentUserRequest): Promise<UpdateCurrentUserResponse> {
    return this.request(
      API_ENDPOINTS.USERS.UPDATE_ME,
      {
        method: 'PATCH',
        body: payload,
        requiresAuth: true,
      },
      applicationUserSchema,
    );
  }

  /**
   * Missing backend contract: POST /api/v1/auth/verify-email/resend.
   */
  public resendEmailVerification(): Promise<ResendEmailVerificationResponse> {
    return this.request(API_ENDPOINTS.AUTH.RESEND_EMAIL_VERIFICATION, {
      method: 'POST',
      requiresAuth: true,
    });
  }

  /**
   * Missing backend contract: GET /api/v1/account/connections.
   */
  public getConnectedAccounts(): Promise<GetConnectedAccountsResponse> {
    return this.request(API_ENDPOINTS.ACCOUNT.CONNECTIONS, {
      method: 'GET',
      requiresAuth: true,
    });
  }

  /**
   * Missing backend contract: DELETE /api/v1/account/connections/:id.
   */
  public disconnectAccount(connectionId: string): Promise<ApiSuccessResponse<null>> {
    return this.request(`${API_ENDPOINTS.ACCOUNT.CONNECTIONS}/${encodeURIComponent(connectionId)}`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  }

  /**
   * Missing backend contract: GET /api/v1/account/preferences.
   */
  public getAccountPreferences(): Promise<GetAccountPreferencesResponse> {
    return this.request(API_ENDPOINTS.ACCOUNT.PREFERENCES, {
      method: 'GET',
      requiresAuth: true,
    });
  }

  /**
   * Missing backend contract: PATCH /api/v1/account/preferences.
   */
  public updateAccountPreferences(
    payload: UpdateAccountPreferencesRequest,
  ): Promise<UpdateAccountPreferencesResponse> {
    return this.request<AccountPreferencesDto>(API_ENDPOINTS.ACCOUNT.PREFERENCES, {
      method: 'PATCH',
      body: payload,
      requiresAuth: true,
    });
  }
}

export const apiClient = new ApiClient();

import { z } from 'zod';
import { API_DEFAULT_TIMEOUT_MS, API_PATHS, resolveApiBaseUrl } from '@/services/api/api-config';
import { BackendApiError, isBackendApiError, normalizeHttpError } from '@/services/api/api-error';
import {
  ApiAuthInterceptor,
  type AuthFailureListener,
  type TokenProvider,
} from '@/services/api/interceptors/auth.interceptor';
import type {
  AdminDashboardSummaryDto,
  AdminRoleStatisticsDto,
  AdminUpdateUserRequest,
  AdminUpdateUserStatusRequest,
  AdminUserQuery,
  AdminUserStatisticsDto,
  ApiRequestOptions,
  ApiSuccessResponse,
  ApplicationSessionDto,
  AuditLogDto,
  AuditLogQuery,
  BackendAuthMeDto,
  BackendAuthStatusDto,
  BackendPermissionDto,
  BackendRoleDto,
  CreateRoleRequest,
  CurrentUserPermissionsPlaceholderDto,
  CurrentUserRolesPlaceholderDto,
  PaginatedResponse,
  UpdateRolePermissionsRequest,
  UpdateRoleRequest,
} from '@/services/api/api-types';
import type {
  GetAccountPreferencesResponse,
  GetConnectedAccountsResponse,
  ResendEmailVerificationResponse,
  UpdateAccountPreferencesRequest,
  UpdateAccountPreferencesResponse,
} from '@/services/api/contracts';
import type { ApplicationUser, UpdateUserProfilePayload } from '@/types/user.types';

const apiEnvelopeSchema = z.object({
  success: z.boolean(),
  statusCode: z.number().optional(),
  message: z.string(),
  data: z.unknown(),
  timestamp: z.string().optional(),
});

/**
 * Centralized HTTP client communicating with the Auth0 Authentication System backends.
 * Single client instance shared across authentication, authorization, account, and admin modules.
 */
export class ApiClient {
  private readonly baseUrl: string;
  private readonly authInterceptor = new ApiAuthInterceptor();
  private readonly timeoutMs: number;

  constructor(baseUrl?: string, timeoutMs = API_DEFAULT_TIMEOUT_MS) {
    this.baseUrl = resolveApiBaseUrl(baseUrl);
    this.timeoutMs = timeoutMs;
  }

  public setTokenProvider(provider: TokenProvider | null): void {
    this.authInterceptor.setTokenProvider(provider);
  }

  public subscribeAuthFailures(listener: AuthFailureListener): () => void {
    return this.authInterceptor.subscribeAuthFailures(listener);
  }

  public async request<TData>(
    path: string,
    options: ApiRequestOptions = {},
  ): Promise<ApiSuccessResponse<TData>> {
    const {
      method = 'GET',
      headers: customHeaders = {},
      query,
      body,
      requiresAuth = true,
      signal,
    } = options;

    const url = this.buildUrl(path, query);
    const headers = new Headers({
      Accept: 'application/json',
      ...customHeaders,
    });

    if (body !== undefined && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    await this.authInterceptor.attachAuthHeaders(headers, requiresAuth, path);

    const controller = new AbortController();
    let timedOut = false;

    const abortHandler = () => {
      controller.abort();
    };

    if (signal) {
      if (signal.aborted) {
        controller.abort();
      } else {
        signal.addEventListener('abort', abortHandler, { once: true });
      }
    }

    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, this.timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
        credentials: 'omit',
      });

      const payload = await this.parseResponseBody(response);

      if (!response.ok) {
        const apiError = normalizeHttpError({
          statusCode: response.status,
          payload,
          path,
          retryAfterHeader: response.headers.get('Retry-After'),
        });
        this.authInterceptor.notifyBackendAuthFailure(apiError, path);
        throw apiError;
      }

      const envelopeResult = apiEnvelopeSchema.safeParse(payload);
      if (envelopeResult.success && envelopeResult.data.success) {
        return {
          success: true,
          statusCode: envelopeResult.data.statusCode ?? response.status,
          message: envelopeResult.data.message,
          data: envelopeResult.data.data as TData,
          timestamp: envelopeResult.data.timestamp ?? new Date().toISOString(),
        };
      }

      if (envelopeResult.success && !envelopeResult.data.success) {
        const apiError = normalizeHttpError({
          statusCode: response.status,
          payload,
          path,
        });
        this.authInterceptor.notifyBackendAuthFailure(apiError, path);
        throw apiError;
      }

      return {
        success: true,
        statusCode: response.status,
        message: 'OK',
        data: payload as TData,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      if (isBackendApiError(error)) {
        throw error;
      }

      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new BackendApiError({
          statusCode: timedOut ? 408 : 499,
          errorCode: timedOut ? 'REQUEST_TIMEOUT' : 'REQUEST_CANCELLED',
          message: timedOut
            ? 'Backend request timed out. Please verify the API server is reachable.'
            : 'Request was cancelled.',
          path,
        });
      }

      throw new BackendApiError({
        statusCode: 0,
        errorCode: 'NETWORK_ERROR',
        message:
          'Unable to connect to the backend API server. Verify PUBLIC_API_BASE_URL and CORS settings.',
        path,
      });
    } finally {
      clearTimeout(timeoutId);
      if (signal) {
        signal.removeEventListener('abort', abortHandler);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Authentication & Authorization Endpoints
  // ---------------------------------------------------------------------------

  public getAuthStatus(signal?: AbortSignal): Promise<ApiSuccessResponse<BackendAuthStatusDto>> {
    return this.request<BackendAuthStatusDto>(API_PATHS.AUTH_STATUS, {
      requiresAuth: false,
      signal,
    });
  }

  public getAuthMe(signal?: AbortSignal): Promise<ApiSuccessResponse<BackendAuthMeDto>> {
    return this.request<BackendAuthMeDto>(API_PATHS.AUTH_ME, { signal });
  }

  public getAuthPermissionsPlaceholder(
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<CurrentUserPermissionsPlaceholderDto>> {
    return this.request<CurrentUserPermissionsPlaceholderDto>(
      API_PATHS.AUTH_PERMISSIONS_PLACEHOLDER,
      { signal },
    );
  }

  // ---------------------------------------------------------------------------
  // Current User Profile & Self-Service Account Endpoints
  // ---------------------------------------------------------------------------

  public getCurrentUser(signal?: AbortSignal): Promise<ApiSuccessResponse<ApplicationUser>> {
    return this.request<ApplicationUser>(API_PATHS.CURRENT_USER, { signal });
  }

  public updateCurrentUser(
    payload: UpdateUserProfilePayload,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<ApplicationUser>> {
    return this.request<ApplicationUser>(API_PATHS.CURRENT_USER, {
      method: 'PATCH',
      body: payload,
      signal,
    });
  }

  public getCurrentUserRolesPlaceholder(
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<CurrentUserRolesPlaceholderDto>> {
    return this.request<CurrentUserRolesPlaceholderDto>(API_PATHS.CURRENT_USER_ROLES_PLACEHOLDER, {
      signal,
    });
  }

  public getCurrentUserPermissionsPlaceholder(
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<CurrentUserPermissionsPlaceholderDto>> {
    return this.request<CurrentUserPermissionsPlaceholderDto>(
      API_PATHS.CURRENT_USER_PERMISSIONS_PLACEHOLDER,
      { signal },
    );
  }

  // ---------------------------------------------------------------------------
  // Admin Dashboard & Statistics Endpoints
  // ---------------------------------------------------------------------------

  public getAdminDashboard(
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<AdminDashboardSummaryDto>> {
    return this.request<AdminDashboardSummaryDto>(API_PATHS.ADMIN_DASHBOARD, { signal });
  }

  public getAdminUserStatistics(
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<AdminUserStatisticsDto>> {
    return this.request<AdminUserStatisticsDto>(API_PATHS.ADMIN_USERS_STATS, { signal });
  }

  public getAdminRoleStatistics(
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<AdminRoleStatisticsDto>> {
    return this.request<AdminRoleStatisticsDto>(API_PATHS.ADMIN_ROLES_STATS, { signal });
  }

  // ---------------------------------------------------------------------------
  // User Administration Endpoints
  // ---------------------------------------------------------------------------

  public getUsers(
    query?: AdminUserQuery,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<PaginatedResponse<ApplicationUser> | ApplicationUser[]>> {
    return this.request<PaginatedResponse<ApplicationUser> | ApplicationUser[]>(API_PATHS.USERS, {
      query: query as Record<string, string | number | boolean | undefined> | undefined,
      signal,
    });
  }

  public getUserById(
    userId: string,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<ApplicationUser>> {
    return this.request<ApplicationUser>(`${API_PATHS.USERS}/${encodeURIComponent(userId)}`, {
      signal,
    });
  }

  public adminUpdateUser(
    userId: string,
    payload: AdminUpdateUserRequest,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<ApplicationUser>> {
    return this.request<ApplicationUser>(`${API_PATHS.USERS}/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: payload,
      signal,
    });
  }

  public updateUserStatus(
    userId: string,
    payload: AdminUpdateUserStatusRequest,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<ApplicationUser>> {
    return this.request<ApplicationUser>(
      `${API_PATHS.USERS}/${encodeURIComponent(userId)}/status`,
      {
        method: 'PATCH',
        body: payload,
        signal,
      },
    );
  }

  public assignUserRole(
    userId: string,
    roleId: string,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<unknown>> {
    return this.request<unknown>(`${API_PATHS.USERS}/${encodeURIComponent(userId)}/roles`, {
      method: 'POST',
      body: { roleId },
      signal,
    });
  }

  public revokeUserRole(
    userId: string,
    roleId: string,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<unknown>> {
    return this.request<unknown>(
      `${API_PATHS.USERS}/${encodeURIComponent(userId)}/roles/${encodeURIComponent(roleId)}`,
      {
        method: 'DELETE',
        signal,
      },
    );
  }

  // ---------------------------------------------------------------------------
  // Roles & Permissions Administration Endpoints
  // ---------------------------------------------------------------------------

  public getRoles(
    query?: { page?: number; limit?: number },
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<PaginatedResponse<BackendRoleDto> | BackendRoleDto[]>> {
    return this.request<PaginatedResponse<BackendRoleDto> | BackendRoleDto[]>(API_PATHS.ROLES, {
      query,
      signal,
    });
  }

  public getRoleById(
    roleId: string,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<BackendRoleDto>> {
    return this.request<BackendRoleDto>(`${API_PATHS.ROLES}/${encodeURIComponent(roleId)}`, {
      signal,
    });
  }

  public createRole(
    payload: CreateRoleRequest,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<BackendRoleDto>> {
    return this.request<BackendRoleDto>(API_PATHS.ROLES, {
      method: 'POST',
      body: payload,
      signal,
    });
  }

  public updateRole(
    roleId: string,
    payload: UpdateRoleRequest,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<BackendRoleDto>> {
    return this.request<BackendRoleDto>(`${API_PATHS.ROLES}/${encodeURIComponent(roleId)}`, {
      method: 'PATCH',
      body: payload,
      signal,
    });
  }

  public deleteRole(
    roleId: string,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<unknown>> {
    return this.request<unknown>(`${API_PATHS.ROLES}/${encodeURIComponent(roleId)}`, {
      method: 'DELETE',
      signal,
    });
  }

  public getRolePermissions(
    roleId: string,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<BackendPermissionDto[]>> {
    return this.request<BackendPermissionDto[]>(
      `${API_PATHS.ROLES}/${encodeURIComponent(roleId)}/permissions`,
      { signal },
    );
  }

  public updateRolePermissions(
    roleId: string,
    payload: UpdateRolePermissionsRequest,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<unknown>> {
    return this.request<unknown>(
      `${API_PATHS.ROLES}/${encodeURIComponent(roleId)}/permissions`,
      {
        method: 'PUT',
        body: payload,
        signal,
      },
    );
  }

  public getPermissions(
    query?: { page?: number; limit?: number },
    signal?: AbortSignal,
  ): Promise<
    ApiSuccessResponse<PaginatedResponse<BackendPermissionDto> | BackendPermissionDto[]>
  > {
    return this.request<PaginatedResponse<BackendPermissionDto> | BackendPermissionDto[]>(
      API_PATHS.PERMISSIONS,
      { query, signal },
    );
  }

  // ---------------------------------------------------------------------------
  // Read-Only Audit Logs Endpoints
  // ---------------------------------------------------------------------------

  public getAuditLogs(
    query?: AuditLogQuery,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<PaginatedResponse<AuditLogDto> | AuditLogDto[]>> {
    return this.request<PaginatedResponse<AuditLogDto> | AuditLogDto[]>(API_PATHS.AUDIT_LOGS, {
      query: query as Record<string, string | number | boolean | undefined> | undefined,
      signal,
    });
  }

  public getAuditLogById(
    auditLogId: string,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<AuditLogDto>> {
    return this.request<AuditLogDto>(`${API_PATHS.AUDIT_LOGS}/${encodeURIComponent(auditLogId)}`, {
      signal,
    });
  }

  // ---------------------------------------------------------------------------
  // Typed Session Management Contracts (Pending Backend Endpoints — 404/501 Handled)
  // ---------------------------------------------------------------------------

  public getMySessions(
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<PaginatedResponse<ApplicationSessionDto> | ApplicationSessionDto[]>> {
    return this.request<PaginatedResponse<ApplicationSessionDto> | ApplicationSessionDto[]>(
      API_PATHS.CURRENT_USER_SESSIONS_PLACEHOLDER,
      { signal },
    );
  }

  public revokeMySession(
    sessionId: string,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<unknown>> {
    return this.request<unknown>(
      `${API_PATHS.CURRENT_USER_SESSIONS_PLACEHOLDER}/${encodeURIComponent(sessionId)}`,
      {
        method: 'DELETE',
        signal,
      },
    );
  }

  public revokeOtherMySessions(signal?: AbortSignal): Promise<ApiSuccessResponse<unknown>> {
    return this.request<unknown>(`${API_PATHS.CURRENT_USER_SESSIONS_PLACEHOLDER}/others`, {
      method: 'DELETE',
      signal,
    });
  }

  public getAdminSessions(
    query?: { page?: number; limit?: number; search?: string; status?: string; userId?: string },
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<PaginatedResponse<ApplicationSessionDto> | ApplicationSessionDto[]>> {
    return this.request<PaginatedResponse<ApplicationSessionDto> | ApplicationSessionDto[]>(
      API_PATHS.ADMIN_SESSIONS_PLACEHOLDER,
      {
        query,
        signal,
      },
    );
  }

  public revokeAdminSession(
    sessionId: string,
    signal?: AbortSignal,
  ): Promise<ApiSuccessResponse<unknown>> {
    return this.request<unknown>(
      `${API_PATHS.ADMIN_SESSIONS_PLACEHOLDER}/${encodeURIComponent(sessionId)}`,
      {
        method: 'DELETE',
        signal,
      },
    );
  }

  // ---------------------------------------------------------------------------
  // Phase 3 Account Contracts (Preserved)
  // ---------------------------------------------------------------------------

  public resendEmailVerification(signal?: AbortSignal): Promise<ResendEmailVerificationResponse> {
    return this.request<ResendEmailVerificationResponse['data']>(API_PATHS.RESEND_VERIFICATION, {
      method: 'POST',
      body: {},
      signal,
    });
  }

  public getConnectedAccounts(signal?: AbortSignal): Promise<GetConnectedAccountsResponse> {
    return this.request<GetConnectedAccountsResponse['data']>(API_PATHS.CONNECTED_ACCOUNTS, {
      signal,
    });
  }

  public getAccountPreferences(signal?: AbortSignal): Promise<GetAccountPreferencesResponse> {
    return this.request<GetAccountPreferencesResponse['data']>(API_PATHS.ACCOUNT_PREFERENCES, {
      signal,
    });
  }

  public updateAccountPreferences(
    payload: UpdateAccountPreferencesRequest,
    signal?: AbortSignal,
  ): Promise<UpdateAccountPreferencesResponse> {
    return this.request<UpdateAccountPreferencesResponse['data']>(API_PATHS.ACCOUNT_PREFERENCES, {
      method: 'PATCH',
      body: payload,
      signal,
    });
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  private buildUrl(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${normalizedPath}`);

    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== '') {
          url.searchParams.set(key, String(value));
        }
      }
    }

    return url.toString();
  }

  private async parseResponseBody(response: Response): Promise<unknown> {
    if (response.status === 204) {
      return null;
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      try {
        return await response.json();
      } catch {
        return null;
      }
    }

    try {
      const text = await response.text();
      if (!text) return null;
      try {
        return JSON.parse(text) as unknown;
      } catch {
        return { message: text };
      }
    } catch {
      return null;
    }
  }
}

export const apiClient = new ApiClient();

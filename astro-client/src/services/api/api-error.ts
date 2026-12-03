import type { ApiClientError, ApiErrorResponse } from '@/types/api.types';

/**
 * Strongly-typed, normalized error thrown by the centralized backend API client.
 * Never exposes internal stack traces or credential values to the UI.
 */
export class BackendApiError extends Error implements ApiClientError {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly details?: unknown;
  public readonly path?: string;
  public readonly requestId?: string;
  public readonly retryAfterSeconds?: number;

  constructor(options: {
    statusCode: number;
    errorCode: string;
    message: string;
    details?: unknown;
    path?: string;
    requestId?: string;
    retryAfterSeconds?: number;
  }) {
    super(options.message);
    this.name = 'ApiClientError';
    this.statusCode = options.statusCode;
    this.errorCode = options.errorCode;
    this.details = options.details;
    this.path = options.path;
    this.requestId = options.requestId;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }

  public get isUnauthorized(): boolean {
    return this.statusCode === 401;
  }

  public get isForbidden(): boolean {
    return this.statusCode === 403;
  }

  public get isNotFound(): boolean {
    return this.statusCode === 404 || this.statusCode === 501;
  }

  public get isRateLimited(): boolean {
    return this.statusCode === 429;
  }

  public get isServerError(): boolean {
    return this.statusCode >= 500;
  }

  public get isTimeout(): boolean {
    return this.errorCode === 'REQUEST_TIMEOUT';
  }

  public get isNetworkError(): boolean {
    return this.errorCode === 'NETWORK_ERROR';
  }
}

export function isBackendApiError(value: unknown): value is BackendApiError {
  return (
    value instanceof BackendApiError ||
    (Boolean(value) &&
      typeof value === 'object' &&
      'statusCode' in (value as Record<string, unknown>) &&
      'errorCode' in (value as Record<string, unknown>))
  );
}

export function parseRetryAfterSeconds(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const numeric = Number(headerValue);
  if (Number.isFinite(numeric) && numeric >= 0) {
    return Math.ceil(numeric);
  }
  return undefined;
}

export function normalizeHttpError(options: {
  statusCode: number;
  payload: unknown;
  path?: string;
  retryAfterHeader?: string | null;
}): BackendApiError {
  const { statusCode, payload, path, retryAfterHeader } = options;
  const retryAfterSeconds = parseRetryAfterSeconds(retryAfterHeader ?? null);

  if (payload && typeof payload === 'object') {
    const body = payload as Partial<ApiErrorResponse> & {
      code?: string;
      error?: { code?: string; details?: unknown };
    };
    const errorCode =
      body.errorCode ??
      body.error?.code ??
      body.code ??
      defaultErrorCodeForStatus(statusCode);
    const message = sanitizeErrorMessage(
      typeof body.message === 'string' && body.message.trim()
        ? body.message
        : defaultMessageForStatus(statusCode, retryAfterSeconds),
    );

    return new BackendApiError({
      statusCode,
      errorCode,
      message,
      details: body.error?.details ?? body.errors,
      path: body.path ?? path,
      requestId: body.requestId,
      retryAfterSeconds,
    });
  }

  return new BackendApiError({
    statusCode,
    errorCode: defaultErrorCodeForStatus(statusCode),
    message: defaultMessageForStatus(statusCode, retryAfterSeconds),
    path,
    retryAfterSeconds,
  });
}

function defaultErrorCodeForStatus(statusCode: number): string {
  if (statusCode === 401) return 'UNAUTHORIZED';
  if (statusCode === 403) return 'FORBIDDEN';
  if (statusCode === 404 || statusCode === 501) return 'ENDPOINT_NOT_FOUND';
  if (statusCode === 429) return 'RATE_LIMITED';
  if (statusCode >= 500) return 'SERVER_ERROR';
  return 'API_REQUEST_FAILED';
}

function defaultMessageForStatus(statusCode: number, retryAfterSeconds?: number): string {
  if (statusCode === 401) {
    return 'Authentication required or session token expired. Please sign in again.';
  }
  if (statusCode === 403) {
    return 'Access denied. You lack the required role or permission for this operation.';
  }
  if (statusCode === 404) {
    return 'The requested backend endpoint or resource was not found.';
  }
  if (statusCode === 501) {
    return 'This backend contract is not implemented on the connected API server.';
  }
  if (statusCode === 429) {
    return retryAfterSeconds !== undefined
      ? `Too many requests. Please wait ${retryAfterSeconds}s before retrying.`
      : 'Too many requests. Please slow down and try again shortly.';
  }
  if (statusCode >= 500) {
    return 'The backend service encountered an internal error. Please try again later.';
  }
  return `Request failed with status ${statusCode}.`;
}

function sanitizeErrorMessage(message: string): string {
  // Never pass overly verbose stack traces or accidental Bearer token fragments to UI state
  return message.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]').slice(0, 320);
}

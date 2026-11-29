/**
 * Standard success response envelope shared across backend services
 * (express-server, nest-server, fastify-server, hono-server).
 */
export interface ApiSuccessResponse<T> {
  success: true;
  statusCode?: number;
  message: string;
  data: T;
  timestamp: string;
}

/**
 * Standard error response envelope returned by backend exception filters/handlers.
 */
export interface ApiErrorResponse {
  success: false;
  statusCode?: number;
  errorCode?: string;
  message: string;
  error?: {
    code?: string;
    details?: unknown;
  };
  errors?: unknown;
  path?: string;
  requestId?: string;
  timestamp: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items?: T[];
  data?: T[];
  pagination: PaginationMeta;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequestOptions {
  method?: HttpMethod;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  requiresAuth?: boolean;
  signal?: AbortSignal;
}

export interface ApiClientError extends Error {
  statusCode: number;
  errorCode: string;
  details?: unknown;
}

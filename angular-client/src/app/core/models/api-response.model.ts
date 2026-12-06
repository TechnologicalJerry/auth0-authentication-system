/**
 * Standardized API envelopes matching express-server, nest-server, fastify-server, and hono-server.
 */
export interface ApiSuccessResponse<TData> {
  readonly success: true;
  readonly statusCode?: number;
  readonly message: string;
  readonly data: TData;
  readonly timestamp: string;
}

export interface ApiErrorResponse {
  readonly success: false;
  readonly statusCode?: number;
  readonly errorCode?: string;
  readonly message: string;
  readonly errors?: unknown;
  readonly path?: string;
  readonly requestId?: string;
  readonly timestamp: string;
}

export interface PaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
}

export interface PaginatedResponse<TItem> {
  readonly items: readonly TItem[];
  readonly pagination: PaginationMeta;
}

export interface NormalizedAppError {
  readonly statusCode: number;
  readonly code: string;
  readonly message: string;
  readonly timestamp: string;
  readonly retryable: boolean;
}

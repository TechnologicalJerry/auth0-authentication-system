import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';
import { APP_ENVIRONMENT } from '../config/app.config.tokens';
import type { ApiSuccessResponse } from '../models/api-response.model';

export interface RequestQueryParams {
  readonly [key: string]: string | number | boolean | undefined;
}

/**
 * Centralized typed HTTP client wrapper targeting the monorepo REST APIs.
 * Full authentication token attachment will be wired inside HTTP interceptors in Phase 2.
 */
@Injectable({ providedIn: 'root' })
export class ApiClientService {
  private readonly http = inject(HttpClient);
  private readonly env = inject(APP_ENVIRONMENT);

  public get<TData>(path: string, query?: RequestQueryParams): Observable<ApiSuccessResponse<TData>> {
    return this.http.get<ApiSuccessResponse<TData>>(this.buildUrl(path), {
      params: this.toHttpParams(query),
    });
  }

  public post<TData, TBody = unknown>(
    path: string,
    body: TBody,
  ): Observable<ApiSuccessResponse<TData>> {
    return this.http.post<ApiSuccessResponse<TData>>(this.buildUrl(path), body);
  }

  public patch<TData, TBody = unknown>(
    path: string,
    body: TBody,
  ): Observable<ApiSuccessResponse<TData>> {
    return this.http.patch<ApiSuccessResponse<TData>>(this.buildUrl(path), body);
  }

  public delete<TData>(path: string): Observable<ApiSuccessResponse<TData>> {
    return this.http.delete<ApiSuccessResponse<TData>>(this.buildUrl(path));
  }

  private buildUrl(path: string): string {
    const base = this.env.api.baseUrl.replace(/\/+$/, '');
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${base}${normalizedPath}`;
  }

  private toHttpParams(query?: RequestQueryParams): HttpParams {
    let params = new HttpParams();
    if (!query) return params;

    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }
}

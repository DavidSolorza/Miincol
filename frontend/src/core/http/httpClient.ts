/**
 * Native Fetch HTTP Client (Zero Commercial SDKs)
 * Handles headers, timeout, JSON serialization, and structured error mapping.
 * Aligned with Technical Governance Contract v2026.4.0
 */

import { ENV } from '../config/env.config';
import { HttpError } from '../errors/app.error';
import { AppLogger } from '../errors/app-logger';
import { serviceBus } from '../bus';

export interface HttpRequestOptions extends RequestInit {
  timeoutMs?: number;
  queryParams?: Record<string, string | number | boolean | undefined>;
}

export class NativeHttpClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string = ENV.apiBaseUrl) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  public async get<T>(path: string, options?: HttpRequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  public async post<T>(path: string, body?: unknown, options?: HttpRequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  public async put<T>(path: string, body?: unknown, options?: HttpRequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  public async patch<T>(path: string, body?: unknown, options?: HttpRequestOptions): Promise<T> {
    return this.request<T>(path, {
      ...options,
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  public async delete<T>(path: string, options?: HttpRequestOptions): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }

  private async request<T>(path: string, options: HttpRequestOptions = {}): Promise<T> {
    const { timeoutMs = ENV.requestTimeoutMs, queryParams, headers, ...rest } = options;
    const url = this.buildUrl(path, queryParams);
    const method = rest.method || 'GET';

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const authHeaders: Record<string, string> = {};
    if (typeof localStorage !== 'undefined') {
      try {
        const tok = localStorage.getItem('misincol_auth_token');
        if (tok) authHeaders['Authorization'] = `Bearer ${tok}`;
      } catch { /* ignore */ }
    }

    try {
      const response = await fetch(url, {
        ...rest,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...authHeaders,
          ...headers,
        },
      });

      if (!response.ok) {
        let errMessage = `HTTP request failed with status ${response.status}`;
        let errBody: unknown = undefined;
        try {
          errBody = await response.json();
          const nested = (errBody as { error?: { message?: string; code?: string }; message?: string });
          if (typeof nested?.error?.message === 'string') errMessage = nested.error.message;
          else if (typeof nested?.message === 'string') errMessage = nested.message;
        } catch { /* Fallback to default message */ }

        if (response.status === 401 && !url.includes('/auth/login')) {
          try {
            const errCode = (errBody as { error?: { code?: string }; code?: string })?.error?.code || (errBody as { code?: string })?.code;
            const isTokenLogout =
              errCode === 'SESSION_EXPIRED' ||
              errCode === 'TOKEN_EXPIRED' ||
              errCode === 'INVALID_TOKEN' ||
              errCode === 'MISSING_TOKEN' ||
              (Boolean(authHeaders['Authorization']) && /sesi[oó]n|expirad|token|jwt|signature/i.test(errMessage));
            if (isTokenLogout) {
              if (typeof sessionStorage !== 'undefined' && errMessage) {
                sessionStorage.setItem('logout_reason', errMessage);
              }
              if (typeof localStorage !== 'undefined') localStorage.removeItem('misincol_auth_token');
              serviceBus.publish('auth:logout', undefined);
            }
          } catch { /* ignore */ }
        }

        AppLogger.logHttpError(method, url, response.status, errMessage, { status: response.status, body: errBody });
        throw new HttpError(response.status, errMessage, { url, status: response.status });
      }

      if (response.status === 204) return undefined as unknown as T;
      return (await response.json()) as T;
    } catch (err) {
      if (err instanceof HttpError) throw err;
      const isAbort = err instanceof Error && err.name === 'AbortError';
      const msg = isAbort ? `Request to ${url} timed out after ${timeoutMs}ms` : (err as Error).message;
      AppLogger.logHttpError(method, url, isAbort ? 408 : 500, msg, { originalError: err });
      throw new HttpError(isAbort ? 408 : 500, msg, { originalError: err });
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private buildUrl(path: string, queryParams?: Record<string, string | number | boolean | undefined>): string {
    let cleanPath = path.startsWith('/') ? path : `/${path}`;
    if (this.baseUrl.endsWith('/api') && cleanPath.startsWith('/api/')) cleanPath = cleanPath.slice(4);
    const fullUrl = this.baseUrl.startsWith('http://') || this.baseUrl.startsWith('https://')
      ? new URL(`${this.baseUrl}${cleanPath}`)
      : new URL(`${this.baseUrl}${cleanPath}`, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
    if (queryParams) {
      Object.entries(queryParams).forEach(([k, v]) => {
        if (v !== undefined) fullUrl.searchParams.set(k, String(v));
      });
    }
    return fullUrl.toString();
  }
}

export const httpClient = new NativeHttpClient();

import {createClient as createBrowserSupabase} from '@/lib/supabase/client';
import {createClient as createServerSupabase} from '@/lib/supabase/server';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? '';

class ApiError extends Error {
  constructor(
    public status: number,
    public body: string,
    message?: string
  ) {
    super(message ?? `API ${status}: ${body}`);
    this.name = 'ApiError';
  }
}

export {ApiError};

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  /**
   * If false, skip the JSON parse and return the raw Response.
   * Useful for file downloads.
   */
  parseJson?: boolean;
}

function buildHeaders(
  token: string | undefined,
  init: RequestOptions
): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...((init.headers as Record<string, string>) ?? {})
  };

  // Only set Content-Type when we have a JSON-able body and not FormData.
  if (init.body !== undefined && !(init.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

function serializeBody(body: unknown): BodyInit | undefined {
  if (body === undefined) return undefined;
  if (body instanceof FormData) return body;
  if (typeof body === 'string') return body;
  return JSON.stringify(body);
}

async function handleResponse<T>(res: Response, parseJson: boolean): Promise<T> {
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new ApiError(res.status, text);
  }
  if (!parseJson) return res as unknown as T;
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/**
 * Browser-side fetcher. Reads the access token from the Supabase browser
 * client and attaches `Authorization: Bearer <jwt>`.
 *
 * Use only in `'use client'` components / hooks.
 */
export async function apiFetch<T>(
  path: string,
  init: RequestOptions = {}
): Promise<T> {
  const supabase = createBrowserSupabase();
  const {
    data: {session}
  } = await supabase.auth.getSession();
  const token = session?.access_token;

  const {parseJson = true, body, ...rest} = init;

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: buildHeaders(token, init),
    body: serializeBody(body),
    cache: 'no-store'
  });

  return handleResponse<T>(res, parseJson);
}

/**
 * Server-side fetcher (RSC, Route Handlers, Server Actions).
 * Reads the access token via the server Supabase client (cookie-bound).
 */
export async function apiFetchServer<T>(
  path: string,
  init: RequestOptions = {}
): Promise<T> {
  const supabase = await createServerSupabase();
  const {
    data: {session}
  } = await supabase.auth.getSession();
  const token = session?.access_token;

  const {parseJson = true, body, ...rest} = init;

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: buildHeaders(token, init),
    body: serializeBody(body),
    cache: 'no-store'
  });

  return handleResponse<T>(res, parseJson);
}

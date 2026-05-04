import {createClient as createBrowserSupabase} from '@/lib/supabase/client';
import {
  API_BASE,
  type RequestOptions,
  buildHeaders,
  handleResponse,
  serializeBody
} from '@/lib/api/fetcher-shared';

export {ApiError} from '@/lib/api/fetcher-shared';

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

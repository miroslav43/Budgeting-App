import {createClient as createServerSupabase} from '@/lib/supabase/server';
import {
  API_BASE,
  type RequestOptions,
  buildHeaders,
  handleResponse,
  serializeBody
} from '@/lib/api/fetcher-shared';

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

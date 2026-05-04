import {QueryClient, isServer} from '@tanstack/react-query';

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false
      },
      mutations: {retry: 0}
    }
  });
}

let browserClient: QueryClient | undefined;

/**
 * Returns a QueryClient safe to use across server and browser contexts.
 *
 * - On the server: a fresh client per request (no cross-request state leak).
 * - On the browser: a singleton, so navigation doesn't tear down caches.
 *
 * Per TanStack docs, do NOT wrap this in `useState(() => new QueryClient())`
 * inside the App Router — that pattern can drop the client during initial
 * Suspense.
 */
export function getQueryClient(): QueryClient {
  if (isServer) return makeQueryClient();
  return (browserClient ??= makeQueryClient());
}

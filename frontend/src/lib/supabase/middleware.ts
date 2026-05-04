import {NextResponse, type NextRequest} from 'next/server';
import {createServerClient} from '@supabase/ssr';

/**
 * Middleware-only helper that refreshes the Supabase session and writes the
 * refreshed cookies onto the outgoing response.
 *
 * Note: the project's combined middleware (next-intl + Supabase) lives in
 * `src/middleware.ts` and integrates this logic inline so the response
 * object can be carried through both layers. This helper is exported in
 * case a downstream consumer needs Supabase-only middleware.
 *
 * CRITICAL: must call `getUser()` (not `getSession()`) — `getUser` hits
 * `/auth/v1/user` which forces a token refresh and writes the refreshed
 * cookies via `setAll`.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({request});

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          toSet.forEach(({name, value}) => request.cookies.set(name, value));
          response = NextResponse.next({request});
          toSet.forEach(({name, value, options}) =>
            response.cookies.set(name, value, options)
          );
        }
      }
    }
  );

  const {
    data: {user}
  } = await supabase.auth.getUser();

  return {response, user};
}

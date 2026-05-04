import createIntlMiddleware from 'next-intl/middleware';
import {NextResponse, type NextRequest} from 'next/server';
import {createServerClient} from '@supabase/ssr';
import {routing} from '@/lib/i18n/routing';

const intlMiddleware = createIntlMiddleware(routing);

// Protected routes (matches both /dashboard and /en/dashboard etc.)
const PROTECTED =
  /^\/(?:[a-z]{2}\/)?(dashboard|transactions|budgets|categories|goals|insights|reports|statements|upload|settings)/;

export async function middleware(request: NextRequest) {
  // 1. Run next-intl FIRST. It either rewrites/redirects or returns a NextResponse
  //    we can mutate further with Supabase cookies.
  const intlResponse = intlMiddleware(request);

  // If next-intl issued a redirect (e.g. /pricing → /en/pricing), let it through.
  if (intlResponse.headers.get('location')) return intlResponse;

  // 2. Carry the response forward to Supabase so its setAll writes onto the same response.
  let response = intlResponse;
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          toSet.forEach(({name, value}) => request.cookies.set(name, value));
          // Re-create response from the (possibly modified) request so cookie writes survive.
          response = NextResponse.next({request});
          // Replay intl response headers (e.g. x-middleware-request-*).
          intlResponse.headers.forEach((v, k) => response.headers.set(k, v));
          toSet.forEach(({name, value, options}) =>
            response.cookies.set(name, value, options)
          );
        }
      }
    }
  );

  // 3. Force a refresh + verified user fetch. THIS line is what triggers setAll.
  //    CRITICAL: must use getUser() not getSession() — getUser hits /auth/v1/user
  //    and forces token refresh.
  const {
    data: {user}
  } = await supabase.auth.getUser();

  // 4. Route protection.
  if (!user && PROTECTED.test(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    // Skip Next internals, static assets, and the auth callback route.
    '/((?!_next/static|_next/image|favicon.ico|auth/callback|api|.*\\..*).*)'
  ]
};

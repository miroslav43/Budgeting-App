import {NextResponse, type NextRequest} from 'next/server';
import {createServerClient} from '@supabase/ssr';
import {cookies} from 'next/headers';

/**
 * Supabase OAuth + magic-link + password-recovery callback.
 *
 * Lives outside [locale] so the redirect URL is locale-agnostic.
 * The middleware matcher excludes /auth/callback so it runs cleanly here.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next') ?? '/dashboard';

  if (!code) {
    return NextResponse.redirect(new URL('/login', url.origin));
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          for (const {name, value, options} of toSet) {
            cookieStore.set(name, value, options);
          }
        }
      }
    }
  );

  const {error} = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const failureUrl = new URL('/login', url.origin);
    failureUrl.searchParams.set('error', encodeURIComponent(error.message));
    return NextResponse.redirect(failureUrl);
  }

  // Allow callers to override the post-auth landing page (e.g. ?next=/reset-password).
  const safeNext = next.startsWith('/') ? next : '/dashboard';
  return NextResponse.redirect(new URL(safeNext, url.origin));
}

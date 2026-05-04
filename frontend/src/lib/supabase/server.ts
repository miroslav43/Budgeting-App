import {cookies} from 'next/headers';
import {createServerClient} from '@supabase/ssr';

/**
 * Server-side Supabase client for RSC, Route Handlers, and Server Actions.
 *
 * Next 16: `cookies()` is async — must be awaited. The `setAll` callback
 * may be called from a pure Server Component where cookie writes throw,
 * so we swallow the error there. The middleware refresh handles the
 * actual cookie writes.
 */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({name, value, options}) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            /* called from a Server Component — safe to ignore;
               middleware will refresh on the next request. */
          }
        }
      }
    }
  );
}

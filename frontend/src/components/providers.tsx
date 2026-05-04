'use client';

import {QueryClientProvider} from '@tanstack/react-query';
import {ReactQueryDevtools} from '@tanstack/react-query-devtools';
import type {ReactNode} from 'react';
import {getQueryClient} from '@/lib/query/get-query-client';

/**
 * Combines TanStack Query (and any other client-only providers) into a single
 * boundary. Mounted from `[locale]/layout.tsx`, beneath next-intl + theme so
 * server-rendered translations and theme tokens are always available above it.
 */
export function Providers({children}: {children: ReactNode}) {
  const queryClient = getQueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
    </QueryClientProvider>
  );
}

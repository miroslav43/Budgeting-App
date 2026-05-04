'use client';

import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {createClient} from '@/lib/supabase/client';
import {statementKeys} from '@/lib/api/queries/statements';
import type {Statement, CreateStatementResponse} from '@/types';

/**
 * Uploads a single PDF to FastAPI multipart endpoint with the bearer JWT.
 * The backend persists to Storage + creates the statement row + queues the
 * processing pipeline as a BackgroundTask.
 */
export function useUploadPdf() {
  const qc = useQueryClient();
  const tToasts = useTranslations('Toasts');

  return useMutation<Statement, Error, File>({
    mutationFn: async (file: File) => {
      const supabase = createClient();
      const {
        data: {session}
      } = await supabase.auth.getSession();
      const token = session?.access_token;

      const fd = new FormData();
      fd.append('file', file, file.name);

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/statements/upload`,
        {
          method: 'POST',
          headers: token ? {Authorization: `Bearer ${token}`} : undefined,
          body: fd
        }
      );

      if (!res.ok) {
        const body = await res.text();
        throw new Error(body || `Upload failed (${res.status})`);
      }
      const data = (await res.json()) as Statement | CreateStatementResponse;
      // Backend may return either Statement directly or {statement, uploadUrl}.
      return 'statement' in data ? data.statement : data;
    },
    onSuccess: () => {
      qc.invalidateQueries({queryKey: statementKeys.all});
      toast.success(tToasts('uploaded'));
    },
    onError: (err) => {
      toast.error(err.message || tToasts('error'));
    }
  });
}

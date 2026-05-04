'use client';

import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {apiFetch} from '@/lib/api/fetcher';
import {insightKeys} from '@/lib/api/queries/insights';
import type {Insight} from '@/types';

export function useDismissInsight() {
  const qc = useQueryClient();
  const tToasts = useTranslations('Toasts');

  return useMutation<unknown, Error, {id: string}, {previous: Insight[] | undefined}>({
    mutationFn: ({id}) =>
      apiFetch(`/insights/${id}/dismiss`, {method: 'PATCH'}),
    onMutate: async ({id}) => {
      await qc.cancelQueries({queryKey: insightKeys.all});
      const previous = qc.getQueryData<Insight[]>(insightKeys.list());
      qc.setQueriesData<Insight[]>(
        {queryKey: insightKeys.all},
        (old) => old?.filter((i) => i.id !== id)
      );
      return {previous};
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(insightKeys.list(), ctx.previous);
      toast.error(tToasts('error'));
    },
    onSettled: () => {
      qc.invalidateQueries({queryKey: insightKeys.all});
    }
  });
}

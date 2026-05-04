'use client';

import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {apiFetch} from '@/lib/api/fetcher';
import {transactionKeys, type TransactionFilters} from '@/lib/api/queries/transactions';
import type {PaginatedResponse, Transaction} from '@/types';

type Vars = {id: string; ignored: boolean};

export function useToggleIgnored(filters: TransactionFilters) {
  const qc = useQueryClient();
  const tToasts = useTranslations('Toasts');

  return useMutation<Transaction, Error, Vars, {previous: PaginatedResponse<Transaction> | undefined; key: ReturnType<typeof transactionKeys.list>}>({
    mutationFn: ({id, ignored}) =>
      apiFetch<Transaction>(`/transactions/${id}`, {
        method: 'PATCH',
        body: {ignored}
      }),
    onMutate: async ({id, ignored}) => {
      const key = transactionKeys.list(filters);
      await qc.cancelQueries({queryKey: key});
      const previous = qc.getQueryData<PaginatedResponse<Transaction>>(key);
      if (previous) {
        qc.setQueryData<PaginatedResponse<Transaction>>(key, {
          ...previous,
          items: previous.items.map((tx) =>
            tx.id === id ? {...tx, ignored} : tx
          )
        });
      }
      return {previous, key};
    },
    onSuccess: (_data, vars) => {
      toast.success(
        vars.ignored ? tToasts('transactionIgnored') : tToasts('transactionRestored')
      );
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(ctx.key, ctx.previous);
      toast.error(tToasts('error'));
    },
    onSettled: () => {
      qc.invalidateQueries({queryKey: transactionKeys.all});
      qc.invalidateQueries({queryKey: ['dashboard']});
    }
  });
}

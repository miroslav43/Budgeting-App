'use client';

import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {apiFetch} from '@/lib/api/fetcher';
import {transactionKeys, type TransactionFilters} from '@/lib/api/queries/transactions';
import type {PaginatedResponse, Transaction} from '@/types';

type Vars = {id: string; category: string; subcategory?: string | null};

/**
 * Optimistic update for editing a transaction's category (and optional
 * subcategory). Rolls back on error, invalidates the broader transactions cache
 * on settle.
 */
export function useUpdateCategory(filters: TransactionFilters) {
  const qc = useQueryClient();
  const tToasts = useTranslations('Toasts');

  return useMutation<Transaction, Error, Vars, {previous: PaginatedResponse<Transaction> | undefined; key: ReturnType<typeof transactionKeys.list>}>({
    mutationFn: ({id, category, subcategory}) =>
      apiFetch<Transaction>(`/transactions/${id}`, {
        method: 'PATCH',
        body:
          subcategory === undefined ? {category} : {category, subcategory}
      }),
    onMutate: async ({id, category, subcategory}) => {
      const key = transactionKeys.list(filters);
      await qc.cancelQueries({queryKey: key});
      const previous = qc.getQueryData<PaginatedResponse<Transaction>>(key);
      if (previous) {
        qc.setQueryData<PaginatedResponse<Transaction>>(key, {
          ...previous,
          items: previous.items.map((tx) =>
            tx.id === id
              ? {
                  ...tx,
                  category,
                  // Mirror what the server stores: empty string clears to null,
                  // so the optimistic value matches the post-settle refetch.
                  subcategory:
                    subcategory === undefined
                      ? tx.subcategory
                      : subcategory || null
                }
              : tx
          )
        });
      }
      return {previous, key};
    },
    onSuccess: () => {
      toast.success(tToasts('categoryUpdated'));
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

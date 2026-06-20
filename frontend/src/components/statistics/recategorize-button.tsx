'use client';

import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {Loader2, Sparkles} from 'lucide-react';
import {apiFetch} from '@/lib/api/fetcher';
import {analyticsKeys} from '@/lib/api/queries/analytics';
import {transactionKeys} from '@/lib/api/queries/transactions';
import {Button} from '@/components/ui/button';

type RecategorizeResult = {
  total: number;
  ruleClassified: number;
  aiClassified: number;
};

export function RecategorizeButton() {
  const t = useTranslations('Statistics');
  const qc = useQueryClient();

  const mutation = useMutation<RecategorizeResult, Error, void>({
    mutationFn: () =>
      apiFetch<RecategorizeResult>('/transactions/recategorize', {
        method: 'POST'
      }),
    onSuccess: (result) => {
      qc.invalidateQueries({queryKey: transactionKeys.all});
      qc.invalidateQueries({queryKey: ['dashboard']});
      qc.invalidateQueries({queryKey: analyticsKeys.all});
      toast.success(t('recategorizeDone', {count: result.total}));
    },
    onError: () => {
      toast.error(t('recategorizeError'));
    }
  });

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => mutation.mutate()}
      disabled={mutation.isPending}
      className="gap-1.5"
    >
      {mutation.isPending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Sparkles className="h-3.5 w-3.5" />
      )}
      {t('recategorize')}
    </Button>
  );
}

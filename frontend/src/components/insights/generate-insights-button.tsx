'use client';

import {useMutation, useQueryClient} from '@tanstack/react-query';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {Loader2, Sparkles} from 'lucide-react';
import {apiFetch} from '@/lib/api/fetcher';
import {insightKeys} from '@/lib/api/queries/insights';
import {Button} from '@/components/ui/button';

export function GenerateInsightsButton() {
  const t = useTranslations('Insights');
  const tToasts = useTranslations('Toasts');
  const qc = useQueryClient();

  const generate = useMutation({
    mutationFn: () =>
      apiFetch('/ai/generate-insights', {method: 'POST'}),
    onSuccess: async () => {
      toast.success(tToasts('saved'));
      // Soft-poll: refetch insights a few times to surface new ones.
      for (let i = 0; i < 4; i++) {
        await new Promise((r) => setTimeout(r, 2500));
        await qc.invalidateQueries({queryKey: insightKeys.all});
      }
    },
    onError: (err: Error) => toast.error(err.message || tToasts('error'))
  });

  return (
    <Button
      onClick={() => generate.mutate()}
      disabled={generate.isPending}
      className="gap-2"
    >
      {generate.isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Sparkles className="h-4 w-4" />
      )}
      {generate.isPending ? t('generating') : t('generate')}
    </Button>
  );
}

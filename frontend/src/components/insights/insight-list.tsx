'use client';

import {useQuery} from '@tanstack/react-query';
import {useTranslations} from 'next-intl';
import {Sparkles} from 'lucide-react';
import {insightsQuery} from '@/lib/api/queries/insights';
import {InsightCard} from '@/components/insights/insight-card';
import {Skeleton} from '@/components/ui/skeleton';

export function InsightList() {
  const t = useTranslations('Insights.empty');
  const {data, isLoading} = useQuery(insightsQuery());

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({length: 4}).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-card/40 px-8 py-20 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
          <Sparkles className="h-5 w-5" />
        </span>
        <h3 className="mt-5 text-lg font-semibold">{t('title')}</h3>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          {t('body')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {data.map((i) => (
        <InsightCard key={i.id} insight={i} />
      ))}
    </div>
  );
}

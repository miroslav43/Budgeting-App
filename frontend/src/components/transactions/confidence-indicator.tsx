'use client';

import {Badge} from '@/components/ui/badge';
import {cn} from '@/lib/utils';

type Props = {
  score: number | null | undefined;
};

export function ConfidenceIndicator({score}: Props) {
  if (score == null) return null;

  const pct = Math.round(score * 100);
  const tone =
    pct >= 85
      ? 'border-accent/40 bg-accent/10 text-accent'
      : pct >= 60
        ? 'border-chart-3/40 bg-chart-3/10 text-chart-3'
        : 'border-chart-5/40 bg-chart-5/10 text-chart-5';

  return (
    <Badge
      variant="outline"
      className={cn('font-mono text-[10px] tabular-nums', tone)}
    >
      {pct}%
    </Badge>
  );
}

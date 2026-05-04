'use client';

import {useTranslations} from 'next-intl';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Upload
} from 'lucide-react';
import type {StatementStatus} from '@/types';
import {Badge} from '@/components/ui/badge';
import {cn} from '@/lib/utils';

const STYLES: Record<StatementStatus, string> = {
  uploaded: 'border-border/60 bg-muted text-muted-foreground',
  processing: 'border-chart-2/40 bg-chart-2/10 text-chart-2',
  processed: 'border-accent/40 bg-accent/10 text-accent',
  failed: 'border-destructive/40 bg-destructive/10 text-destructive',
  requires_ocr: 'border-chart-3/40 bg-chart-3/10 text-chart-3'
};

const ICONS: Record<StatementStatus, typeof Upload> = {
  uploaded: Upload,
  processing: Loader2,
  processed: CheckCircle2,
  failed: AlertCircle,
  requires_ocr: AlertTriangle
};

export function StatusBadge({status}: {status: StatementStatus}) {
  const t = useTranslations('StatementStatus');
  const Icon = ICONS[status];

  return (
    <Badge
      variant="outline"
      className={cn(
        'gap-1.5 rounded-md font-medium',
        STYLES[status]
      )}
    >
      <Icon
        className={cn(
          'h-3 w-3',
          status === 'processing' && 'animate-spin'
        )}
      />
      {t(status)}
    </Badge>
  );
}

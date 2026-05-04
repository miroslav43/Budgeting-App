'use client';

import {useTranslations} from 'next-intl';
import {Loader2} from 'lucide-react';

const PHASES = [
  'downloading',
  'extracting_text',
  'ai_extracting',
  'persisting',
  'categorizing'
] as const;

type Phase = (typeof PHASES)[number];

export function ProcessingPhaseIndicator({phase}: {phase: string | null}) {
  const t = useTranslations('Statements.processingPhase');
  if (!phase) return null;

  const known = (PHASES as readonly string[]).includes(phase) ? (phase as Phase) : null;

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <Loader2 className="h-3 w-3 animate-spin text-chart-2" />
      {known ? t(known) : phase}
    </span>
  );
}

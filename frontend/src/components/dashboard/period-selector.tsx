'use client';

import {useTranslations} from 'next-intl';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {cn} from '@/lib/utils';

export type PeriodPreset = '3m' | '6m' | '12m';

export type PeriodValue = {
  period?: PeriodPreset;
  start?: string;
  end?: string;
};

const PRESETS: PeriodPreset[] = ['3m', '6m', '12m'];

type Props = {
  value: PeriodValue;
  onChange: (next: PeriodValue) => void;
};

export function PeriodSelector({value, onChange}: Props) {
  const t = useTranslations('Statistics');
  const isCustom = Boolean(value.start || value.end);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="inline-flex rounded-lg border border-border/60 bg-card p-1">
        {PRESETS.map((preset) => {
          const active = !isCustom && (value.period ?? '6m') === preset;
          return (
            <Button
              key={preset}
              type="button"
              variant={active ? 'default' : 'ghost'}
              size="sm"
              className={cn('h-7 px-3 text-xs', !active && 'text-muted-foreground')}
              onClick={() => onChange({period: preset})}
            >
              {t(`presets.${preset}`)}
            </Button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <Input
          type="date"
          aria-label={t('customStart')}
          value={value.start ?? ''}
          onChange={(e) =>
            onChange({start: e.target.value || undefined, end: value.end})
          }
          className="h-8 w-[9.5rem] text-xs"
        />
        <span className="text-xs text-muted-foreground">–</span>
        <Input
          type="date"
          aria-label={t('customEnd')}
          value={value.end ?? ''}
          onChange={(e) =>
            onChange({start: value.start, end: e.target.value || undefined})
          }
          className="h-8 w-[9.5rem] text-xs"
        />
      </div>
    </div>
  );
}

'use client';

import {useTranslations} from 'next-intl';
import {
  AlertTriangle,
  Lightbulb,
  ScrollText,
  Sparkles,
  TrendingUp,
  X
} from 'lucide-react';
import type {Insight, InsightSeverity, InsightType} from '@/types';
import {useDismissInsight} from '@/hooks/use-dismiss-insight';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {Card, CardContent} from '@/components/ui/card';
import {cn} from '@/lib/utils';

const TYPE_ICONS: Record<InsightType, typeof Sparkles> = {
  forecast: TrendingUp,
  alert: AlertTriangle,
  recommendation: Lightbulb,
  report: ScrollText,
  spending_pattern: Sparkles,
  anomaly: AlertTriangle,
  goal_progress: Sparkles
};

const SEVERITY_STYLES: Record<InsightSeverity, string> = {
  info: 'border-chart-2/40 bg-chart-2/5',
  warning: 'border-chart-3/50 bg-chart-3/5',
  critical: 'border-destructive/50 bg-destructive/5'
};

const SEVERITY_BADGE: Record<InsightSeverity, string> = {
  info: 'border-chart-2/40 bg-chart-2/15 text-chart-2',
  warning: 'border-chart-3/40 bg-chart-3/15 text-chart-3',
  critical: 'border-destructive/40 bg-destructive/15 text-destructive'
};

export function InsightCard({insight}: {insight: Insight}) {
  const tInsights = useTranslations('Insights');
  const tType = useTranslations('Insights.type');
  const tSeverity = useTranslations('Insights.severity');
  const dismiss = useDismissInsight();

  const Icon = TYPE_ICONS[insight.type] ?? Sparkles;

  return (
    <Card
      className={cn(
        'border-border/60 transition-shadow',
        SEVERITY_STYLES[insight.severity]
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <span
            className={cn(
              'inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg border',
              SEVERITY_BADGE[insight.severity]
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold">{insight.title}</h3>
              <Badge variant="outline" className="border-border/60 text-[10px] uppercase tracking-wider">
                {tType(insight.type)}
              </Badge>
              <Badge
                variant="outline"
                className={cn('text-[10px] uppercase tracking-wider', SEVERITY_BADGE[insight.severity])}
              >
                {tSeverity(insight.severity)}
              </Badge>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/85">
              {insight.content}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground"
            onClick={() => dismiss.mutate({id: insight.id})}
            disabled={dismiss.isPending}
            aria-label={tInsights('dismiss')}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

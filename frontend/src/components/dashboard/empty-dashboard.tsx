import {getTranslations} from 'next-intl/server';
import {Upload, ArrowRight} from 'lucide-react';
import {Link} from '@/lib/i18n/navigation';
import {Button} from '@/components/ui/button';

export async function EmptyDashboard() {
  const t = await getTranslations('Dashboard.emptyState');

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/60 bg-card/50 px-8 py-20 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 text-accent">
        <Upload className="h-6 w-6" />
      </span>
      <h2 className="mt-6 text-2xl font-semibold tracking-tight">
        {t('title')}
      </h2>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
        {t('body')}
      </p>
      <Button size="lg" asChild className="mt-8">
        <Link href="/dashboard/upload" className="gap-2">
          {t('cta')}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </div>
  );
}

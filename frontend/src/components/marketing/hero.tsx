import {getTranslations} from 'next-intl/server';
import {ArrowRight, Sparkles} from 'lucide-react';
import {Link} from '@/lib/i18n/navigation';
import {Button} from '@/components/ui/button';

export async function Hero() {
  const t = await getTranslations('Marketing.Hero');

  return (
    <section className="relative overflow-hidden border-b border-border/40">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[480px] w-[680px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-accent/15 blur-3xl dark:bg-accent/10" />
        <div className="absolute right-0 top-1/3 h-72 w-72 rounded-full bg-chart-2/15 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            Finansaur
          </span>

          <h1 className="mt-6 text-balance text-5xl font-semibold tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            {t('titleA')}{' '}
            <span className="bg-gradient-to-br from-accent to-chart-2 bg-clip-text text-transparent">
              {t('titleB')}
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-balance text-lg text-muted-foreground sm:text-xl">
            {t('subtitle')}
          </p>

          <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/signup">
                {t('ctaPrimary')}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="ghost" asChild>
              <Link href="/features">{t('ctaSecondary')}</Link>
            </Button>
          </div>
        </div>

        <div className="relative mx-auto mt-20 max-w-5xl">
          <div className="rounded-2xl border border-border/60 bg-card p-2 shadow-2xl shadow-black/5 dark:shadow-black/30">
            <div className="rounded-xl border border-border/40 bg-muted/30 p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-border/40 pb-4">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-chart-3/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-accent/60" />
                </div>
                <p className="text-xs text-muted-foreground">finansaur.app · dashboard</p>
                <span className="text-xs text-muted-foreground">2026-05</span>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  {label: 'Income', value: '12.450,00 RON', tone: 'text-accent'},
                  {label: 'Expenses', value: '8.730,42 RON', tone: 'text-chart-5'},
                  {label: 'Savings', value: '29,9%', tone: 'text-chart-2'}
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-lg border border-border/40 bg-card p-4"
                  >
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">
                      {s.label}
                    </p>
                    <p className={`mt-2 text-2xl font-semibold ${s.tone}`}>
                      {s.value}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-6 grid gap-2">
                {[
                  {category: 'Food & Groceries', pct: 38},
                  {category: 'Transport', pct: 22},
                  {category: 'Subscriptions', pct: 16}
                ].map((row) => (
                  <div
                    key={row.category}
                    className="flex items-center gap-3 rounded-md border border-border/40 bg-card px-3 py-2.5"
                  >
                    <span className="flex-1 text-sm text-foreground/90">
                      {row.category}
                    </span>
                    <div className="hidden h-1.5 flex-[2] overflow-hidden rounded-full bg-muted sm:block">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{width: `${row.pct}%`}}
                      />
                    </div>
                    <span className="w-10 text-right text-xs text-muted-foreground">
                      {row.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

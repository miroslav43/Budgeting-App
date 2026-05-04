import {getTranslations} from 'next-intl/server';
import {Check} from 'lucide-react';

export async function SolutionSection() {
  const t = await getTranslations('Marketing.Solution');

  const items = [t('point1'), t('point2'), t('point3')];

  return (
    <section className="border-b border-border/40 py-24">
      <div className="mx-auto grid max-w-7xl gap-16 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t('title')}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            {t('body')}
          </p>
          <ul className="mt-8 space-y-3">
            {items.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm">
                <span className="mt-0.5 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full border border-accent/40 bg-accent/15 text-accent">
                  <Check className="h-3 w-3" />
                </span>
                <span className="text-foreground/90">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-xl shadow-black/5 dark:shadow-black/30">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Categorisire automată
            </p>
            <div className="mt-4 space-y-3">
              {[
                {merchant: 'Mega Image Bd. Unirii', amount: '−214,30 RON', cat: 'Food & Groceries'},
                {merchant: 'OMV', amount: '−320,00 RON', cat: 'Fuel'},
                {merchant: 'Netflix', amount: '−59,99 RON', cat: 'Subscriptions'},
                {merchant: 'STB Abonament', amount: '−80,00 RON', cat: 'Transport'}
              ].map((row) => (
                <div
                  key={row.merchant}
                  className="flex items-center justify-between rounded-lg border border-border/40 bg-background px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium">{row.merchant}</p>
                    <p className="text-xs text-muted-foreground">{row.cat}</p>
                  </div>
                  <p className="text-sm font-semibold tabular-nums">{row.amount}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="pointer-events-none absolute -inset-x-12 -bottom-12 -z-10 h-40 rounded-full bg-accent/10 blur-3xl" />
        </div>
      </div>
    </section>
  );
}

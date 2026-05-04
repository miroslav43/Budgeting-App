import {getTranslations} from 'next-intl/server';
import {
  PieChart,
  TrendingUp,
  Wallet,
  Target,
  Bell,
  Languages,
  Lock
} from 'lucide-react';

export async function FeatureGrid() {
  const t = await getTranslations('Marketing.Features');

  const features = [
    {icon: PieChart, title: t('item1Title'), body: t('item1Body')},
    {icon: TrendingUp, title: t('item2Title'), body: t('item2Body')},
    {icon: Wallet, title: t('item3Title'), body: t('item3Body')},
    {icon: Target, title: t('item4Title'), body: t('item4Body')},
    {icon: Bell, title: t('item5Title'), body: t('item5Body')},
    {icon: Languages, title: t('item6Title'), body: t('item6Body')},
    {icon: Lock, title: t('item7Title'), body: t('item7Body')}
  ] as const;

  return (
    <section className="border-b border-border/40 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t('title')}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">{t('subtitle')}</p>
        </div>
        <div className="mt-16 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border/60 bg-border/60 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="bg-background p-6">
              <f.icon className="h-5 w-5 text-accent" aria-hidden />
              <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {f.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

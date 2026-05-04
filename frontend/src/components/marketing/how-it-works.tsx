import {getTranslations} from 'next-intl/server';
import {Upload, Brain, BarChart3} from 'lucide-react';

export async function HowItWorks() {
  const t = await getTranslations('Marketing.HowItWorks');

  const steps = [
    {n: '01', icon: Upload, title: t('step1Title'), body: t('step1Body')},
    {n: '02', icon: Brain, title: t('step2Title'), body: t('step2Body')},
    {n: '03', icon: BarChart3, title: t('step3Title'), body: t('step3Body')}
  ] as const;

  return (
    <section className="border-b border-border/40 bg-muted/20 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t('title')}
          </h2>
        </div>
        <div className="mx-auto mt-16 grid max-w-5xl gap-6 sm:grid-cols-3">
          {steps.map((s) => (
            <div
              key={s.n}
              className="relative overflow-hidden rounded-xl border border-border/60 bg-background p-7"
            >
              <p className="font-mono text-xs text-muted-foreground">{s.n}</p>
              <s.icon className="mt-3 h-6 w-6 text-accent" />
              <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {s.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

import {getTranslations} from 'next-intl/server';
import {AlertCircle, Calendar, FileQuestion} from 'lucide-react';

export async function ProblemSection() {
  const t = await getTranslations('Marketing.Problem');

  const points = [
    {icon: FileQuestion, body: t('point1')},
    {icon: AlertCircle, body: t('point2')},
    {icon: Calendar, body: t('point3')}
  ] as const;

  return (
    <section className="border-b border-border/40 bg-muted/30 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t('title')}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">{t('body')}</p>
        </div>
        <div className="mx-auto mt-16 grid max-w-5xl gap-6 sm:grid-cols-3">
          {points.map((p, i) => (
            <div
              key={i}
              className="rounded-xl border border-border/60 bg-background p-6"
            >
              <p.icon className="h-5 w-5 text-muted-foreground" aria-hidden />
              <p className="mt-3 text-sm leading-relaxed text-foreground/90">
                {p.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

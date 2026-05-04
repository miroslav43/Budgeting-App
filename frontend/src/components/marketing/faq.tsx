import {getTranslations} from 'next-intl/server';

export async function FaqSection() {
  const t = await getTranslations('Marketing.FAQ');

  const items = [
    {q: t('q1'), a: t('a1')},
    {q: t('q2'), a: t('a2')},
    {q: t('q3'), a: t('a3')},
    {q: t('q4'), a: t('a4')},
    {q: t('q5'), a: t('a5')}
  ];

  return (
    <section className="border-b border-border/40 bg-muted/20 py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t('title')}
          </h2>
        </div>
        <div className="mt-12 divide-y divide-border/60 rounded-xl border border-border/60 bg-background">
          {items.map((it) => (
            <details key={it.q} className="group p-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium">
                <span>{it.q}</span>
                <span className="text-muted-foreground transition group-open:rotate-180">
                  ▾
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {it.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

import {getTranslations} from 'next-intl/server';
import {Shield, Lock, Database, EyeOff} from 'lucide-react';

export async function SecuritySection() {
  const t = await getTranslations('Marketing.Security');

  const items = [
    {icon: Shield},
    {icon: Lock},
    {icon: Database},
    {icon: EyeOff}
  ] as const;

  return (
    <section className="border-b border-border/40 bg-primary text-primary-foreground py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {t('title')}
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-primary-foreground/70">
            {t('body')}
          </p>
        </div>
        <div className="mx-auto mt-16 grid max-w-5xl grid-cols-2 gap-4 sm:grid-cols-4">
          {items.map((it, i) => (
            <div
              key={i}
              className="flex items-center justify-center rounded-xl border border-primary-foreground/10 bg-primary-foreground/5 px-3 py-8 backdrop-blur"
            >
              <it.icon className="h-6 w-6 text-accent" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

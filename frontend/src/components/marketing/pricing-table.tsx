import {getTranslations} from 'next-intl/server';
import {Check} from 'lucide-react';
import {Link} from '@/lib/i18n/navigation';
import {Button} from '@/components/ui/button';
import {cn} from '@/lib/utils';

export async function PricingTable({
  showHeader = true
}: {
  showHeader?: boolean;
} = {}) {
  const t = await getTranslations('Marketing.Pricing');

  const tiers = [
    {
      id: 'free' as const,
      features: [
        t('free.feature1'),
        t('free.feature2'),
        t('free.feature3'),
        t('free.feature4')
      ],
      highlight: false
    },
    {
      id: 'pro' as const,
      features: [
        t('pro.feature1'),
        t('pro.feature2'),
        t('pro.feature3'),
        t('pro.feature4'),
        t('pro.feature5'),
        t('pro.feature6')
      ],
      highlight: true
    },
    {
      id: 'plus' as const,
      features: [
        t('plus.feature1'),
        t('plus.feature2'),
        t('plus.feature3'),
        t('plus.feature4'),
        t('plus.feature5'),
        t('plus.feature6')
      ],
      highlight: false
    }
  ];

  return (
    <section className="border-b border-border/40 py-24" id="pricing">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {showHeader && (
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {t('title')}
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              {t('subtitle')}
            </p>
          </div>
        )}

        <div className="mx-auto mt-16 grid max-w-5xl gap-6 lg:grid-cols-3">
          {tiers.map((tier) => (
            <div
              key={tier.id}
              className={cn(
                'flex flex-col rounded-2xl border p-7',
                tier.highlight
                  ? 'border-accent/60 bg-card shadow-2xl shadow-accent/10 ring-1 ring-accent/40'
                  : 'border-border/60 bg-card'
              )}
            >
              <h3 className="text-2xl font-semibold tracking-tight">
                {t(`${tier.id}.name`)}
              </h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-4xl font-semibold tracking-tight">
                  {t(`${tier.id}.price`)}
                </span>
                <span className="text-sm text-muted-foreground">
                  {t('perMonth')}
                </span>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                {t(`${tier.id}.description`)}
              </p>

              <ul className="mt-6 space-y-2.5 text-sm">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 flex-none text-accent" />
                    <span className="text-foreground/90">{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-8">
                <Button
                  variant={tier.highlight ? 'default' : 'outline'}
                  className="w-full"
                  asChild
                >
                  <Link href="/signup">{t(`${tier.id}.cta`)}</Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

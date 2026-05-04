import {getTranslations, setRequestLocale} from 'next-intl/server';
import type {Metadata} from 'next';
import {PricingTable} from '@/components/marketing/pricing-table';
import {FaqSection} from '@/components/marketing/faq';
import {CtaSection} from '@/components/marketing/cta-section';

type Props = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'Marketing.Pricing'});
  return {title: t('title')};
}

export default async function PricingPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Marketing.Pricing');

  return (
    <>
      <section className="border-b border-border/40 py-20 sm:py-28">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1 className="mt-3 text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            {t('title')}
          </h1>
          <p className="mt-5 text-lg text-muted-foreground">{t('subtitle')}</p>
        </div>
      </section>
      <PricingTable showHeader={false} />
      <FaqSection />
      <CtaSection />
    </>
  );
}

import {setRequestLocale} from 'next-intl/server';
import {Hero} from '@/components/marketing/hero';
import {ProblemSection} from '@/components/marketing/problem-section';
import {SolutionSection} from '@/components/marketing/solution-section';
import {HowItWorks} from '@/components/marketing/how-it-works';
import {FeatureGrid} from '@/components/marketing/feature-grid';
import {SecuritySection} from '@/components/marketing/security-section';
import {PricingTable} from '@/components/marketing/pricing-table';
import {FaqSection} from '@/components/marketing/faq';
import {CtaSection} from '@/components/marketing/cta-section';

type Props = {
  params: Promise<{locale: string}>;
};

export default async function HomePage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  return (
    <>
      <Hero />
      <ProblemSection />
      <SolutionSection />
      <HowItWorks />
      <FeatureGrid />
      <SecuritySection />
      <PricingTable />
      <FaqSection />
      <CtaSection />
    </>
  );
}

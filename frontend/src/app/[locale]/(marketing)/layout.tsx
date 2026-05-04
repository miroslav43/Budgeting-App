import {setRequestLocale} from 'next-intl/server';
import {MarketingHeader} from '@/components/marketing/header';
import {MarketingFooter} from '@/components/marketing/footer';
import type {ReactNode} from 'react';

type Props = {
  children: ReactNode;
  params: Promise<{locale: string}>;
};

export default async function MarketingLayout({children, params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingHeader />
      <main className="flex-1">{children}</main>
      <MarketingFooter />
    </div>
  );
}

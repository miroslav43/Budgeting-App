import {getTranslations, setRequestLocale} from 'next-intl/server';
import type {Metadata} from 'next';
import {SignupForm} from '@/components/forms/signup-form';

type Props = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'Signup'});
  return {title: t('title')};
}

export default async function SignupPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  return <SignupForm />;
}

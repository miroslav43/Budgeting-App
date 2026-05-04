import {getTranslations, setRequestLocale} from 'next-intl/server';
import type {Metadata} from 'next';
import {Mail} from 'lucide-react';
import {ContactForm} from '@/components/marketing/contact-form';

type Props = {
  params: Promise<{locale: string}>;
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'Marketing.Contact'});
  return {title: t('title')};
}

export default async function ContactPage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Marketing.Contact');

  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto grid max-w-5xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            {t('title')}
          </h1>
          <p className="mt-5 text-lg text-muted-foreground">{t('body')}</p>

          <div className="mt-10 space-y-4">
            <a
              href={`mailto:${t('email')}`}
              className="flex items-center gap-4 rounded-xl border border-border/60 bg-card p-5 transition-colors hover:border-accent/40 hover:bg-card/80"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent/15 text-accent">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-medium">Email</p>
                <p className="text-sm text-muted-foreground">{t('email')}</p>
              </div>
            </a>
          </div>
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-7 sm:p-9">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}

import {getTranslations} from 'next-intl/server';
import {ArrowRight} from 'lucide-react';
import {Link} from '@/lib/i18n/navigation';
import {Button} from '@/components/ui/button';

export async function CtaSection() {
  const t = await getTranslations('Marketing.Hero');
  const tNav = await getTranslations('Marketing.Nav');

  return (
    <section className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-card to-muted/30 p-12 sm:p-16">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-accent/15 blur-3xl"
          />
          <div className="relative mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {t('titleA')} {t('titleB')}
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">{t('subtitle')}</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link href="/signup">
                  {t('ctaPrimary')}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="ghost" asChild>
                <Link href="/contact">{tNav('contact')}</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

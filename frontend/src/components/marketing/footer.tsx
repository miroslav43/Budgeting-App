import {getTranslations} from 'next-intl/server';
import {Link} from '@/lib/i18n/navigation';
import {BrandMark} from '@/components/brand-mark';

export async function MarketingFooter() {
  const t = await getTranslations('Marketing.Footer');
  const tFooter = await getTranslations('Footer');
  const tNav = await getTranslations('Marketing.Nav');
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border/40 bg-background">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-5 lg:px-8">
        <div className="lg:col-span-2">
          <BrandMark size="md" />
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">
            {t('tagline')}
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {t('product')}
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/features" className="text-foreground/80 hover:text-foreground">
                {tNav('features')}
              </Link>
            </li>
            <li>
              <Link href="/pricing" className="text-foreground/80 hover:text-foreground">
                {tNav('pricing')}
              </Link>
            </li>
            <li>
              <Link href="/signup" className="text-foreground/80 hover:text-foreground">
                {tNav('signUp')}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {t('company')}
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/about" className="text-foreground/80 hover:text-foreground">
                {tNav('about')}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="text-foreground/80 hover:text-foreground">
                {tNav('contact')}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {t('legal')}
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li className="text-foreground/80">{tFooter('terms')}</li>
            <li className="text-foreground/80">{tFooter('privacy')}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/40">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>© {year} Finansaur. {tFooter('rights')}</p>
          <p>{t('copyright')}</p>
        </div>
      </div>
    </footer>
  );
}

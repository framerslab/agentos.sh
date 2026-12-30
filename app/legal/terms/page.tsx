import type { Metadata } from 'next';
import { defaultLocale } from '@/i18n';
import LocaleLayout from '@/app/[locale]/layout';
import LegalLayout from '@/app/[locale]/legal/layout';
import TermsPage, { generateMetadata as generateTermsMetadata } from '@/app/[locale]/legal/terms/page';

export async function generateMetadata(): Promise<Metadata> {
  return generateTermsMetadata({ params: { locale: defaultLocale } });
}

export default async function TermsRootPage() {
  return (
    <LocaleLayout params={{ locale: defaultLocale }}>
      <LegalLayout>
        <TermsPage params={{ locale: defaultLocale }} />
      </LegalLayout>
    </LocaleLayout>
  );
}

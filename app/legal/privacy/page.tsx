import type { Metadata } from 'next';
import { defaultLocale } from '@/i18n';
import LocaleLayout from '@/app/[locale]/layout';
import LegalLayout from '@/app/[locale]/legal/layout';
import PrivacyPage, { generateMetadata as generatePrivacyMetadata } from '@/app/[locale]/legal/privacy/page';

export async function generateMetadata(): Promise<Metadata> {
  return generatePrivacyMetadata({ params: { locale: defaultLocale } });
}

export default async function PrivacyRootPage() {
  return (
    <LocaleLayout params={{ locale: defaultLocale }}>
      <LegalLayout>
        <PrivacyPage params={{ locale: defaultLocale }} />
      </LegalLayout>
    </LocaleLayout>
  );
}

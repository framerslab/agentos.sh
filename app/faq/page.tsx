import type { Metadata } from 'next';
import { defaultLocale } from '@/i18n';
import LocaleLayout from '@/app/[locale]/layout';
import FAQPage, { generateMetadata as generateFaqMetadata } from '@/app/[locale]/faq/page';

export async function generateMetadata(): Promise<Metadata> {
  return generateFaqMetadata({ params: { locale: defaultLocale } });
}

export default async function FAQRootPage() {
  return (
    <LocaleLayout params={{ locale: defaultLocale }}>
      <FAQPage params={{ locale: defaultLocale }} />
    </LocaleLayout>
  );
}

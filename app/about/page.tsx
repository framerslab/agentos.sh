import type { Metadata } from 'next';
import { defaultLocale } from '@/i18n';
import LocaleLayout from '@/app/[locale]/layout';
import AboutPage, { generateMetadata as generateAboutMetadata } from '@/app/[locale]/about/page';

export async function generateMetadata(): Promise<Metadata> {
  return generateAboutMetadata({ params: { locale: defaultLocale } });
}

export default async function AboutRootPage() {
  return (
    <LocaleLayout params={{ locale: defaultLocale }}>
      <AboutPage params={{ locale: defaultLocale }} />
    </LocaleLayout>
  );
}

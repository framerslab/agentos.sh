import { redirect } from 'next/navigation';
import { defaultLocale } from '../../i18n';

export default function AntiGaslightingRootPage() {
  redirect(`/${defaultLocale}/anti-gaslighting`);
}

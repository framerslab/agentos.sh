import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Terms of Use | AgentOS',
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://agentos.sh/legal/terms/' },
};

export default function TermsShortcutPage() {
  redirect('/legal/terms/');
}

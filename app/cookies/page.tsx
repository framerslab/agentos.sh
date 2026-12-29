import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Cookie Policy | AgentOS',
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://agentos.sh/legal/cookies/' },
};

export default function CookiesShortcutPage() {
  redirect('/legal/cookies/');
}

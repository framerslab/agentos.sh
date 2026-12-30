import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Privacy Guidance | AgentOS',
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://agentos.sh/legal/privacy/' },
};

export default function PrivacyShortcutPage() {
  redirect('/legal/privacy/');
}

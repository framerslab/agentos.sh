import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Security Policy | AgentOS',
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://agentos.sh/legal/security/' },
};

export default function SecurityShortcutPage() {
  redirect('/legal/security/');
}

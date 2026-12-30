import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'AgentOS FAQ: Models, Memory, Cost and Licensing',
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://agentos.sh/faq/' },
};

export default function FaqRootPage() {
  redirect('/faq/');
}

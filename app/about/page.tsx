import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'About AgentOS and Framers Lab',
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://agentos.sh/about/' },
};

export default function AboutRootPage() {
  redirect('/about/');
}

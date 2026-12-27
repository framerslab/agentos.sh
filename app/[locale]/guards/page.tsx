import type { Metadata } from 'next';
import { GuardsExternalRedirect } from '@/components/guards/GuardsExternalRedirect';

export const metadata: Metadata = {
  title: 'GUARDS.md: Open File Format for AI Agent Guardrails',
  description:
    'GUARDS.md lives on its standalone open specification domain at https://guards.md/.',
  alternates: {
    canonical: 'https://guards.md/',
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function GuardsRedirectPage() {
  return <GuardsExternalRedirect />;
}

import type { Metadata } from 'next';
import { GuardsExternalRedirect } from '@/components/guards/GuardsExternalRedirect';

export const metadata: Metadata = {
  title: 'Redirecting to guards.md',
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

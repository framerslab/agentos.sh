import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AgentOS Legal',
  description:
    'Terms, privacy, security and cookie information for the open-source AgentOS runtime.',
};

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative z-10 min-h-screen bg-[var(--color-background-primary)] text-[var(--color-text-primary)]">
      {children}
    </div>
  );
}

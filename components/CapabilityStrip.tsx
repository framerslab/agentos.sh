'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { useLocale } from 'next-intl';
import { ExternalLink } from 'lucide-react';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';

export type CapabilityStripActiveId = 'features' | 'gmi' | 'anti-gaslighting' | 'evals';

export interface CapabilityStripProps {
  active: CapabilityStripActiveId;
  className?: string;
}

const STRIP_LABELS: Record<
  string,
  {
    aria: string;
    scrollLeft: string;
    scrollRight: string;
    overview: string;
    personas: string;
    guard: string;
    guardsMd: string;
    benchmarks: string;
  }
> = {
  en: {
    aria: 'AgentOS capabilities',
    scrollLeft: 'Scroll capabilities left',
    scrollRight: 'Scroll capabilities right',
    overview: 'Overview',
    personas: 'Personas and memory',
    guard: 'False-claim guard',
    guardsMd: 'GUARDS.md',
    benchmarks: 'Benchmarks',
  },
  de: {
    aria: 'AgentOS-Fähigkeiten',
    scrollLeft: 'Fähigkeiten nach links scrollen',
    scrollRight: 'Fähigkeiten nach rechts scrollen',
    overview: 'Überblick',
    personas: 'Personas und Gedächtnis',
    guard: 'Prüfung falscher Aussagen',
    guardsMd: 'GUARDS.md',
    benchmarks: 'Benchmarks',
  },
  es: {
    aria: 'Capacidades de AgentOS',
    scrollLeft: 'Desplazar capacidades a la izquierda',
    scrollRight: 'Desplazar capacidades a la derecha',
    overview: 'Resumen',
    personas: 'Personas y memoria',
    guard: 'Verificador de afirmaciones',
    guardsMd: 'GUARDS.md',
    benchmarks: 'Benchmarks',
  },
  fr: {
    aria: 'Capacités AgentOS',
    scrollLeft: 'Faire défiler les capacités vers la gauche',
    scrollRight: 'Faire défiler les capacités vers la droite',
    overview: 'Vue d’ensemble',
    personas: 'Personas et mémoire',
    guard: 'Vérification des affirmations',
    guardsMd: 'GUARDS.md',
    benchmarks: 'Benchmarks',
  },
  ja: {
    aria: 'AgentOS 機能ナビゲーション',
    scrollLeft: '機能一覧を左へスクロール',
    scrollRight: '機能一覧を右へスクロール',
    overview: '概要',
    personas: 'ペルソナと記憶',
    guard: '虚偽主張チェック',
    guardsMd: 'GUARDS.md',
    benchmarks: 'ベンチマーク',
  },
  ko: {
    aria: 'AgentOS 기능 탐색',
    scrollLeft: '기능 목록 왼쪽으로 스크롤',
    scrollRight: '기능 목록 오른쪽으로 스크롤',
    overview: '개요',
    personas: '페르소나와 기억',
    guard: '거짓 주장 검증',
    guardsMd: 'GUARDS.md',
    benchmarks: '벤치마크',
  },
  pt: {
    aria: 'Capacidades do AgentOS',
    scrollLeft: 'Rolar capacidades para a esquerda',
    scrollRight: 'Rolar capacidades para a direita',
    overview: 'Visão geral',
    personas: 'Personas e memória',
    guard: 'Verificador de afirmações',
    guardsMd: 'GUARDS.md',
    benchmarks: 'Benchmarks',
  },
  zh: {
    aria: 'AgentOS 能力导航',
    scrollLeft: '向左滚动能力导航',
    scrollRight: '向右滚动能力导航',
    overview: '概览',
    personas: '角色与记忆',
    guard: '虚假陈述核查',
    guardsMd: 'GUARDS.md',
    benchmarks: '基准测试',
  },
};

/**
 * 44px single-row capability strip (`DECISIONS.md` Section 4.2).
 * Appears directly below the fixed header on `/features`, `/gmi`, `/anti-gaslighting`,
 * and `/evals` only, scrolling away naturally with the page and showing L/R arrows
 * whenever the strip overflows on narrow viewports.
 */
export function CapabilityStrip({ active, className = '' }: CapabilityStripProps) {
  const locale = useLocale();
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const ui = STRIP_LABELS[locale] ?? STRIP_LABELS.en;

  const items: ReadonlyArray<{
    id: CapabilityStripActiveId | 'guards-md';
    label: string;
    href: string;
    external?: boolean;
  }> = [
    { id: 'features', label: ui.overview, href: `${prefix}/features/` },
    { id: 'gmi', label: ui.personas, href: `${prefix}/gmi/` },
    { id: 'anti-gaslighting', label: ui.guard, href: `${prefix}/anti-gaslighting/` },
    { id: 'guards-md', label: ui.guardsMd, href: 'https://guards.md/', external: true },
    { id: 'evals', label: ui.benchmarks, href: `${prefix}/evals/` },
  ];

  return (
    <div
      className={`mt-[52px] min-[600px]:mt-14 w-full border-b border-[var(--color-border-primary)] bg-[var(--color-background-primary)] ${className}`}
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <HorizontalScrollStrip
          ariaLabel={ui.aria}
          scrollLeftLabel={ui.scrollLeft}
          scrollRightLabel={ui.scrollRight}
          hideScrollbar
          stepPx={200}
        >
          <nav aria-label={ui.aria} className="flex h-11 flex-nowrap items-center gap-5">
            {items.map((item) => {
              const isActive = item.id === active;
              const baseClass = `relative inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-[15px] transition-colors duration-[120ms] ${
                isActive
                  ? 'font-semibold text-[var(--color-text-primary)]'
                  : 'font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`;

              if (item.external) {
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={baseClass}
                  >
                    <span>{item.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[var(--ao-glyph)]" aria-hidden="true" />
                  </a>
                );
              }

              if (locale === 'en') {
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={baseClass}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[var(--color-accent-primary)]"
                      />
                    )}
                  </a>
                );
              }

              return (
                <Link
                  key={item.id}
                  href={item.href as Route}
                  aria-current={isActive ? 'page' : undefined}
                  className={baseClass}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[var(--color-accent-primary)]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </HorizontalScrollStrip>
      </div>
    </div>
  );
}

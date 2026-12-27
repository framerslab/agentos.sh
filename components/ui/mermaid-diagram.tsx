'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import mermaid from 'mermaid';
import { HorizontalScrollStrip } from '@/components/ui/HorizontalScrollStrip';

interface MermaidDiagramProps {
  diagram: string;
  className?: string;
}

const DARK_THEME_VARIABLES = {
  primaryColor: '#1e293b',
  primaryTextColor: '#f8fafc',
  primaryBorderColor: '#818cf8',
  lineColor: '#a78bfa',
  secondaryColor: '#312e81',
  tertiaryColor: '#0f172a',
  background: '#0f172a',
  mainBkg: '#1e293b',
  secondBkg: '#312e81',
  tertiaryBkg: '#0f172a',
  textColor: '#f8fafc',
  mainContrastColor: '#f8fafc',
  nodeBkg: '#1e293b',
  nodeBorder: '#818cf8',
  clusterBkg: '#0f172a',
  clusterBorder: '#475569',
  defaultLinkColor: '#a78bfa',
  titleColor: '#f8fafc',
  edgeLabelBackground: '#0f172a',
  nodeTextColor: '#f8fafc',
  actorBkg: '#1e293b',
  actorBorder: '#818cf8',
  actorTextColor: '#f8fafc',
  actorLineColor: '#64748b',
  signalColor: '#e2e8f0',
  signalTextColor: '#f8fafc',
  labelBoxBkgColor: '#1e293b',
  labelBoxBorderColor: '#818cf8',
  labelTextColor: '#f8fafc',
  loopTextColor: '#f8fafc',
  noteBkgColor: '#312e81',
  noteBorderColor: '#818cf8',
  noteTextColor: '#f8fafc',
  fontSize: '15px',
  fontFamily: 'ui-sans-serif, system-ui, sans-serif',
};

const LIGHT_THEME_VARIABLES = {
  primaryColor: '#f8fafc',
  primaryTextColor: '#0f172a',
  primaryBorderColor: '#6366f1',
  lineColor: '#4f46e5',
  secondaryColor: '#eef2ff',
  tertiaryColor: '#f1f5f9',
  background: '#ffffff',
  mainBkg: '#f8fafc',
  secondBkg: '#eef2ff',
  tertiaryBkg: '#f1f5f9',
  textColor: '#0f172a',
  mainContrastColor: '#0f172a',
  nodeBkg: '#f8fafc',
  nodeBorder: '#6366f1',
  clusterBkg: '#f1f5f9',
  clusterBorder: '#94a3b8',
  defaultLinkColor: '#4f46e5',
  titleColor: '#0f172a',
  edgeLabelBackground: '#ffffff',
  nodeTextColor: '#0f172a',
  actorBkg: '#f8fafc',
  actorBorder: '#6366f1',
  actorTextColor: '#0f172a',
  actorLineColor: '#64748b',
  signalColor: '#0f172a',
  signalTextColor: '#0f172a',
  labelBoxBkgColor: '#eef2ff',
  labelBoxBorderColor: '#6366f1',
  labelTextColor: '#0f172a',
  loopTextColor: '#0f172a',
  noteBkgColor: '#fef3c7',
  noteBorderColor: '#d97706',
  noteTextColor: '#0f172a',
  fontSize: '15px',
  fontFamily: 'ui-sans-serif, system-ui, sans-serif',
};

function MermaidDiagramImpl({ diagram, className = '' }: MermaidDiagramProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [renderState, setRenderState] = useState<{
    svg: string;
    diagram: string;
    theme: 'dark' | 'light';
    error: boolean;
  } | null>(null);
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const seqRef = useRef(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeTheme: 'dark' | 'light' = mounted && resolvedTheme === 'light' ? 'light' : 'dark';

  useEffect(() => {
    if (!mounted) return;
    let cancelled = false;

    const renderDiagram = async () => {
      if (!ref.current) return;
      const isDark = activeTheme === 'dark';

      mermaid.initialize({
        startOnLoad: false,
        theme: isDark ? 'dark' : 'base',
        themeVariables: isDark ? DARK_THEME_VARIABLES : LIGHT_THEME_VARIABLES,
        flowchart: { useMaxWidth: false },
        sequence: { useMaxWidth: false },
      });

      try {
        seqRef.current += 1;
        const renderId = `mermaid-${reactId}-${seqRef.current}`;
        const { svg: rendered } = await mermaid.render(renderId, diagram);
        if (!cancelled) {
          setRenderState({
            svg: rendered,
            diagram,
            theme: activeTheme,
            error: false,
          });
        }
      } catch (error) {
        console.error('Mermaid rendering error:', error);
        if (!cancelled) {
          setRenderState({
            svg: '',
            diagram,
            theme: activeTheme,
            error: true,
          });
        }
      }
    };

    renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [diagram, activeTheme, mounted, reactId]);

  const isCurrent =
    renderState !== null &&
    renderState.diagram === diagram &&
    renderState.theme === activeTheme;

  return (
    <HorizontalScrollStrip
      ariaLabel="Diagram"
      className={`not-prose my-7 rounded-xl border border-[var(--color-border-subtle)] bg-[#ffffff] dark:bg-[#0f172a] p-4 sm:p-6 shadow-sm ${className}`.trim()}
      scrollClassName="rounded-lg"
    >
      <div ref={ref}>
        {isCurrent && renderState.error ? (
          <pre className="m-0 overflow-x-auto whitespace-pre font-mono text-sm leading-relaxed text-slate-900 dark:text-slate-100">
            <code>{diagram}</code>
          </pre>
        ) : isCurrent && renderState.svg ? (
          <div
            className="[&_svg]:mx-auto [&_svg]:block [&_svg]:h-auto"
            dangerouslySetInnerHTML={{ __html: renderState.svg }}
          />
        ) : (
          <div aria-busy="true" className="min-h-[120px]" />
        )}
      </div>
    </HorizontalScrollStrip>
  );
}

// Support both default and named import styles
export const MermaidDiagram = MermaidDiagramImpl;
export default MermaidDiagramImpl;

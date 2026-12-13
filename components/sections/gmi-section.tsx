'use client'

import { motion } from 'framer-motion'
import {
  ArrowRight,
  Brain,
  Check,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { CodeSnippet } from '@/components/ui/CodeSnippet'
import { GmiInteractiveArchitectureSvg } from '@/components/gmi/GmiInteractiveArchitectureSvg'

/* ------------------------------------------------------------------ */
/*  Comparison rows                                                     */
/* ------------------------------------------------------------------ */

const COMPARISON_KEYS = [
  'identity',
  'memory',
  'behavior',
  'selfImprovement',
  'tools',
  'safety',
] as const

/* ------------------------------------------------------------------ */
/*  Code example                                                        */
/* ------------------------------------------------------------------ */

const CODE_EXAMPLE = `import { AgentOS, AgentOSResponseChunkType, BUILT_IN_PERSONAS } from '@framers/agentos';

// Without a ./personas directory, pass personas inline: here the five the package ships.
const agentos = await AgentOS.create({ personas: BUILT_IN_PERSONAS });

for await (const chunk of agentos.processRequest({
  userId: 'user-42',
  sessionId: 'research-q1',
  selectedPersonaId: 'v_researcher',
  textInput: 'Analyze Q1 market trends in AI infrastructure.',
})) {
  if (chunk.type === AgentOSResponseChunkType.TEXT_DELTA) {
    process.stdout.write(chunk.textDelta);
  }
}`

/* ------------------------------------------------------------------ */
/*  Main exported component                                             */
/* ------------------------------------------------------------------ */

/**
 * **Anatomy of a GMI Section**
 *
 * Focused "What is a GMI?" explainer with:
 * - 7-layer interactive concentric ring diagram
 * - GMI vs Traditional Agent comparison
 * - Code example: `AgentOS.create()` and `processRequest()` streaming a GMI reply
 * - CTA to docs
 */
export function GMISection() {
  const t = useTranslations('gmiSection')
  const locale = useLocale()
  const prefix = locale === 'en' ? '' : `/${locale}`

  return (
    <section
      id="gmis"
      className="py-12 sm:py-14 px-4 sm:px-6 lg:px-8 relative overflow-hidden transition-theme section-gradient"
      aria-labelledby="gmi-heading"
    >
      {/* Subtle organic gradient */}
      <div className="absolute inset-0 organic-gradient opacity-20" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* ---- Header ---- */}
        <div className="text-center mb-10">
          <h2
            id="gmi-heading"
            className="text-4xl sm:text-5xl font-extrabold mt-4 mb-4"
          >
            <span className="gradient-text">{t('title')}</span>
          </h2>
          <p
            className="text-lg max-w-3xl mx-auto"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            {t('subtitle')}
          </p>
        </div>

        {/* ---- Interactive Animated GMI Architecture Blueprint ---- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-14"
        >
          <GmiInteractiveArchitectureSvg initialLayer="llmCore" />
        </motion.div>

        {/* ---- GMI vs Traditional Agents ---- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-14"
        >
          <div className="text-center mb-8">
            <h3
              className="text-2xl sm:text-3xl font-bold"
              style={{ color: 'var(--color-text-primary)' }}
            >
              {t('comparisonTitle')}
            </h3>
          </div>

          <div className="max-w-3xl mx-auto space-y-2">
            {COMPARISON_KEYS.map((key, i) => (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="grid grid-cols-2 gap-3 rounded-xl overflow-hidden"
              >
                {/* Traditional */}
                <div
                  className="flex items-start gap-3 p-4 rounded-l-xl"
                  style={{
                    background:
                      i % 2 === 0
                        ? 'var(--color-background-secondary)'
                        : 'var(--color-background-glass)',
                    borderTop: '1px solid var(--color-border-primary)',
                    borderBottom: '1px solid var(--color-border-primary)',
                    borderLeft: '1px solid var(--color-border-primary)',
                  }}
                >
                  <X
                    className="w-4 h-4 mt-0.5 shrink-0"
                    style={{ color: 'var(--color-text-muted)' }}
                  />
                  <span
                    className="text-sm min-w-0 break-words [overflow-wrap:anywhere]"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    {t(`comparison.${key}.traditional`)}
                  </span>
                </div>

                {/* GMI */}
                <div
                  className="flex items-start gap-3 p-4 rounded-r-xl"
                  style={{
                    background:
                      i % 2 === 0
                        ? 'linear-gradient(135deg, color-mix(in srgb, var(--color-accent-primary) 8%, transparent), transparent)'
                        : 'linear-gradient(135deg, color-mix(in srgb, var(--color-accent-primary) 5%, transparent), transparent)',
                    borderTop: '1px solid color-mix(in srgb, var(--color-accent-primary) 20%, transparent)',
                    borderBottom: '1px solid color-mix(in srgb, var(--color-accent-primary) 20%, transparent)',
                    borderRight: '1px solid color-mix(in srgb, var(--color-accent-primary) 20%, transparent)',
                  }}
                >
                  <Check
                    className="w-4 h-4 mt-0.5 shrink-0"
                    style={{ color: 'var(--color-accent-primary)' }}
                  />
                  <span
                    className="text-sm font-medium min-w-0 break-words [overflow-wrap:anywhere]"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    {t(`comparison.${key}.gmi`)}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Column headers — placed after rows for visual clarity on small screens */}
          <div className="max-w-3xl mx-auto grid grid-cols-2 gap-3 mt-3">
            <p
              className="text-sm font-semibold text-center"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              {t('comparisonTraditionalLabel')}
            </p>
            <p
              className="text-sm font-semibold text-center"
              style={{ color: 'var(--color-accent-primary)' }}
            >
              {t('comparisonGmiLabel')}
            </p>
          </div>
        </motion.div>

        {/* ---- Verified Anti-Sycophancy & Bounded Recall Highlight ---- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-14 max-w-4xl mx-auto rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" aria-hidden="true" />
              <h3
                className="text-xl sm:text-2xl font-bold"
                style={{ color: 'var(--color-text-primary)' }}
              >
                Active Anti-Sycophancy &amp; Bounded 500-Session Recall
              </h3>
            </div>
            <a
              href={`${prefix}/gmi/#guardrails`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text-link)] hover:underline"
            >
              <span>Full GMI Benchmarks</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <p
            className="text-[16px] sm:text-[18px] leading-relaxed mb-5"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            <code className="rounded bg-slate-200/70 dark:bg-white/10 px-1.5 py-0.5 font-mono text-[15px]">
              PremiseContradictionGuardrail
            </code>{' '}
            stops polite rollover before false premises poison long-term memory — lifting pushback from{' '}
            <strong style={{ color: 'var(--color-text-primary)' }}>0% to 90.6%</strong> (100% to 3.1% rollover,{' '}
            <strong style={{ color: 'var(--color-text-primary)' }}>+$0.0014</strong>/conv) alongside{' '}
            <strong style={{ color: 'var(--color-text-primary)' }}>4.65x faster</strong> bounded 500-session entity graph recall.
          </p>

          <figure className="mx-auto max-w-[792px] overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-[#0B0F19] p-3 sm:p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/blog/visuals/sycophancy-guardrail-pipeline.svg"
              width={760}
              height={460}
              loading="lazy"
              alt="Stopping Sycophancy Before Memory Write: PremiseContradictionGuardrail raises false-premise pushback from 0% to 90.6% at +$0.0014 per conversation."
              className="h-auto w-full rounded-lg"
            />
          </figure>
        </motion.div>

        {/* ---- Code example ---- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-14"
        >
          <div className="max-w-3xl mx-auto">
            <CodeSnippet
              code={CODE_EXAMPLE}
              language="typescript"
              title={t('codeExampleLabel')}
            />
          </div>
        </motion.div>

        {/* ---- CTA ---- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex flex-nowrap items-center justify-center gap-3 overflow-x-auto pb-1 text-center"
        >
          <a
            href={`${prefix}/gmi/`}
            className="btn-primary inline-flex shrink-0 whitespace-nowrap items-center gap-2"
          >
            <Brain className="w-5 h-5" />
            {t('ctaArchitectureEvals')}
            <ArrowRight className="w-4 h-4" />
          </a>
          <a
            href="https://docs.agentos.sh/architecture/gmi"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-slate-300/80 dark:border-white/[0.16] bg-white/80 dark:bg-white/[0.04] px-5 py-2.5 text-[15px] font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent-primary)] transition-colors"
          >
            {t('ctaExploreDocs')}
            <ArrowRight className="w-4 h-4" />
          </a>
        </motion.div>
      </div>
    </section>
  )
}

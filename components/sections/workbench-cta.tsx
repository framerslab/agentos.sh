import { Cpu, Check, GitBranch } from 'lucide-react'
import { useTranslations } from 'next-intl'

/**
 * AgentOS Workbench CTA. Sits right under the "See AgentOS in action"
 * demo player on the homepage so visitors know the demos are recorded
 * inside Workbench and can run it themselves from a clone (the repo has
 * no releases). MIT-licensed companion to the Apache 2.0 AgentOS runtime.
 */
export function WorkbenchCTA() {
  const t = useTranslations('workbench')

  return (
    <section className="py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white/75 dark:bg-white/[0.03] backdrop-blur-md p-7 sm:p-9">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 h-64 w-64 -translate-y-1/2 translate-x-1/2 rounded-full blur-3xl opacity-20"
            style={{ background: 'var(--color-accent-primary)' }}
          />

          <div className="relative z-10 flex flex-col lg:flex-row items-center gap-8">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-xl bg-gradient-to-br from-[var(--color-accent-primary)] to-[var(--color-accent-secondary)] shadow-lg">
                  <Cpu className="w-6 h-6 text-white" aria-hidden="true" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)]">
                  {t('title')}
                </h2>
              </div>
              <p className="text-[var(--color-text-secondary)] text-base sm:text-lg mb-4 leading-relaxed">
                {t('description')}
              </p>
              <ul className="space-y-2 text-sm text-[var(--color-text-secondary)]">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-500" />
                  {t('feature1')}
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-500" />
                  {t('feature2')}
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-500" />
                  {t('feature3')}
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-3 w-full lg:w-auto">
              <a
                href="https://github.com/framerslab/agentos-workbench"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-semibold bg-[linear-gradient(135deg,#0e7490_0%,#6d28d9_52%,#a21caf_100%)] text-white border border-white/15 shadow-[0_4px_18px_rgba(109,40,217,0.32),inset_0_1px_0_rgba(255,255,255,0.22)] hover:shadow-[0_8px_26px_rgba(109,40,217,0.46)] hover:brightness-110 transition-all"
              >
                <GitBranch className="w-5 h-5" />
                {t('viewGithub')}
              </a>
              <p className="text-sm text-[var(--color-text-secondary)] text-center lg:text-left lg:max-w-xs">
                {t('runLocally')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

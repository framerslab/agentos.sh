import { ArrowRight, ExternalLink } from 'lucide-react';

/**
 * Left-aligned, theme-aware benchmark methodology summary card for `/docs`.
 */
export function MethodologyCTA() {
  return (
    <section
      aria-label="Benchmark methodology"
      className="mt-10 rounded-[10px] border border-[var(--color-border-primary)] bg-[var(--color-background-secondary)] p-6 sm:p-8"
    >
      <h2 className="m-0 text-[22px] sm:text-[26px] font-semibold leading-[1.25] tracking-[-0.015em] text-[var(--color-text-primary)]">
        How the memory numbers were measured
      </h2>

      <p className="m-0 mt-3 max-w-3xl text-[16px] sm:text-[17px] leading-[1.6] text-[var(--color-text-secondary)]">
        agentos-bench is the Apache-2.0 harness behind the memory benchmarks on this site. Its
        leaderboard lists the 87.8% (gpt-6.3-astra) and 86.4% (gpt-6.2-sol) zero-router
        single-reader runs on LongMemEval-S (N = 500) alongside the 70.2% LongMemEval-M run, the
        historical 85.6% routed run, and the 84.2% gpt-4o-only run, with reader model, confidence
        interval, latency, and cost scope disclosed per row. Runs that made a score worse stay on
        the list.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            title: 'Results',
            body: '87.8% (gpt-6.3-astra) and 86.4% (gpt-6.2-sol) on LongMemEval-S (N = 500) with zero routing; 84.2% on gpt-4o alone; 70.2% on 1.5M-token LongMemEval-M.',
          },
          {
            title: 'Judge checks',
            body: 'The gpt-4o judge accepted 1% of deliberately wrong answers on LongMemEval-S and 2% on M. On LoCoMo it accepted 0 of 100 in April and 1 of 50 in December.',
          },
          {
            title: 'Reproducibility',
            body: 'One CLI reruns the benchmarks, --seed fixes the bootstrap resampling behind each interval, and the bench is Apache-2.0 at github.com/framerslab/agentos-bench.',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-[8px] border border-[var(--color-border-primary)] bg-[var(--color-background-primary)] p-4 sm:p-5"
          >
            <div className="text-[15px] font-semibold text-[var(--color-text-primary)]">
              {card.title}
            </div>
            <p className="m-0 mt-1.5 text-[14.5px] leading-[1.55] text-[var(--color-text-secondary)]">
              {card.body}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <a
          href="https://github.com/framerslab/agentos-bench/blob/master/results/LEADERBOARD.md"
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary min-h-[44px]"
        >
          <span>Read the leaderboard</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
        <a
          href="/blog/memory-benchmark-transparency-audit/"
          className="btn-secondary min-h-[44px]"
        >
          <span>Read the transparency audit</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

import { describe, expect, it } from 'vitest';
import {
  resolveEffectiveReducedMotion,
  shouldShowMotionToggle,
  staticPulseProgress,
} from '../motion-policy';

describe('hero reduced-motion policy', () => {
  it('follows the system preference when no user override is set', () => {
    expect(resolveEffectiveReducedMotion(false, null)).toBe(false);
    expect(resolveEffectiveReducedMotion(true, null)).toBe(true);
  });

  it('lets an explicit user opt-in animate even under prefers-reduced-motion', () => {
    expect(resolveEffectiveReducedMotion(true, true)).toBe(false);
    expect(resolveEffectiveReducedMotion(false, false)).toBe(true);
    expect(resolveEffectiveReducedMotion(true, false)).toBe(true);
  });

  it('shows the corner motion toggle only when reduced motion is active or manually toggled', () => {
    expect(shouldShowMotionToggle(false, null)).toBe(false);
    expect(shouldShowMotionToggle(true, null)).toBe(true);
    expect(shouldShowMotionToggle(true, true)).toBe(true);
    expect(shouldShowMotionToggle(false, false)).toBe(true);
  });

  it('computes deterministic pulse positions in [0, 1) with reachable quiet gaps', () => {
    expect(staticPulseProgress(0)).toBeCloseTo(0.31, 5);
    expect(staticPulseProgress(4)).toBeNull();

    const visiblePulses: number[] = [];
    let quietCount = 0;
    for (let i = 0; i < 27; i++) {
      const p = staticPulseProgress(i);
      if (p !== null) {
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThan(1);
        visiblePulses.push(p);
      } else {
        quietCount += 1;
      }
    }
    expect(visiblePulses.length).toBeGreaterThan(0);
    expect(quietCount).toBeGreaterThan(0);
    expect(staticPulseProgress(-5)).toBe(staticPulseProgress(0));
    expect(staticPulseProgress(Number.NaN)).toBe(staticPulseProgress(0));
  });
});

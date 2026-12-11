/**
 * Pure reduced-motion decision helpers for hero visualizations.
 *
 * Respects `prefers-reduced-motion: reduce` by default while allowing an
 * explicit user override (Play/Pause) and deterministic static pulse positions
 * so reduced-motion frames stay rich instead of looking barren or broken.
 */

export function resolveEffectiveReducedMotion(
  systemReducedMotion: boolean,
  userMotionOverride: boolean | null,
): boolean {
  if (userMotionOverride !== null) {
    return !userMotionOverride;
  }
  return systemReducedMotion;
}

export function shouldShowMotionToggle(
  systemReducedMotion: boolean,
  userMotionOverride: boolean | null,
): boolean {
  return systemReducedMotion || userMotionOverride !== null;
}

/**
 * Deterministic pulse progress in [0, 1) for static reduced-motion frames,
 * returning null for edges whose phase falls in the quiet gap.
 */
export function staticPulseProgress(edgeIndex: number): number | null {
  const safeIdx = Number.isFinite(edgeIndex) && edgeIndex >= 0 ? Math.floor(edgeIndex) : 0;
  const prog = ((safeIdx * 0.19 + 0.31) % 1.45) / 1.45;
  return prog < 1 ? prog : null;
}

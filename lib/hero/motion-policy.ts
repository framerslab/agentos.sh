/**
 * Pure reduced-motion decision helpers for hero visualizations.
 *
 * Respects `prefers-reduced-motion: reduce` by default while allowing an
 * explicit user override (Play/Pause) and deterministic static pulse positions
 * so reduced-motion frames stay rich instead of looking barren or broken.
 */

/**
 * Returns whether reduced-motion behavior applies.
 *
 * A non-null `userMotionOverride` takes precedence over `systemReducedMotion`:
 * `true` plays motion and `false` pauses it.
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

/**
 * Returns whether the Animate/Pause control should be shown.
 *
 * The control appears only when the system prefers reduced motion or the user
 * has set an explicit override.
 */
export function shouldShowMotionToggle(
  systemReducedMotion: boolean,
  userMotionOverride: boolean | null,
): boolean {
  return systemReducedMotion || userMotionOverride !== null;
}

/**
 * Deterministic pulse progress in [0, 1) for static reduced-motion frames,
 * returning `null` for edges whose unnormalized phase falls in the quiet gap
 * `[1, 1.45)`.
 */
export function staticPulseProgress(edgeIndex: number): number | null {
  const safeIdx = Number.isFinite(edgeIndex) && edgeIndex >= 0 ? Math.floor(edgeIndex) : 0;
  const phase = (safeIdx * 0.19 + 0.31) % 1.45;
  return phase < 1 ? phase : null;
}

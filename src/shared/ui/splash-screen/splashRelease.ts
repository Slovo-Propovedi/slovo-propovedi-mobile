interface SplashReleaseInput {
  isCapElapsed: boolean
  isContentReady: boolean
  isGatedRoute: boolean
  isThemeHydrated: boolean
}

type SplashReleaseReason = 'cap' | 'ready' | 'ungated-route'

/**
 * Pure splash gate decision.
 *
 * - The safety cap releases even when the app never became ready (a broken gate
 *   or render failure must never hold the splash forever).
 * - Before the persisted theme is hydrated nothing may reveal: the pre-hydration
 *   theme default can differ from the stored one and would flash the wrong
 *   background.
 * - Routes without a gate reveal once the theme is hydrated.
 * - The gated start screen reveals only when its content is laid out and
 *   hydrated.
 * @param input - Release gate signals.
 * @param input.isCapElapsed - Safety ceiling has elapsed.
 * @param input.isContentReady - Start screen is laid out and hydrated.
 * @param input.isGatedRoute - Route waits for the start screen content gate.
 * @param input.isThemeHydrated - Persisted theme has been committed.
 * @returns Release reason, or `null` while the splash must stay held.
 */
export const decideSplashRelease = ({
  isCapElapsed,
  isContentReady,
  isGatedRoute,
  isThemeHydrated,
}: SplashReleaseInput): null | SplashReleaseReason => {
  if (isCapElapsed) return 'cap'
  if (!isThemeHydrated) return null
  if (!isGatedRoute) return 'ungated-route'
  if (!isContentReady) return null
  return 'ready'
}

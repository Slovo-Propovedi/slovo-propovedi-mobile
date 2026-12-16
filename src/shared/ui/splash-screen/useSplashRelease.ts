import { usePathname } from 'expo-router'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { decideSplashRelease } from './splashRelease'
import { hideSplashScreen } from './splashScreen'
import { getSplashState, subscribeToSplashState } from './splashState'

/** Routes whose screen reports content readiness through `SplashInsetsGate`. */
const GATED_PATHS = new Set(['/', '/listen'])
/** Hard safety ceiling: a broken gate must never hold the splash forever. */
export const SPLASH_CAP_MS = 10_000

/**
 * Releases a splash held by `preventSplashAutoHide`.
 *
 * The gated start screen releases it through `SplashInsetsGate` only once the
 * screen is laid out, its local content is hydrated and the persisted theme is
 * hydrated, so the reveal never exposes the window background or the pre-hydration
 * theme. Routes without a gate release after the theme hydration; the cap covers
 * a missing gate or a render failure.
 */
export const useSplashRelease = (): void => {
  const pathname = usePathname()
  const splashState = useSyncExternalStore(subscribeToSplashState, getSplashState)
  const [isCapElapsed, setIsCapElapsed] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsCapElapsed(true), SPLASH_CAP_MS)
    return () => clearTimeout(timer)
  }, [])

  const releaseReason = decideSplashRelease({
    isCapElapsed,
    isContentReady: splashState.contentHydrated && splashState.screenLaidOut,
    isGatedRoute: GATED_PATHS.has(pathname),
    isThemeHydrated: splashState.themeHydrated,
  })

  useEffect(() => {
    if (releaseReason === null || splashState.released) return

    hideSplashScreen()
  }, [releaseReason, splashState.released])
}

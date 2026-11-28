import { usePathname } from 'expo-router'
import { useEffect } from 'react'
import { hideSplashScreen } from './splashScreen'

/** Routes whose screen owns a `SplashInsetsGate` and releases the splash itself. */
const GATED_PATHS = new Set(['/', '/listen'])
/** Last resort: a missing or broken gate must never hold the splash forever. */
export const SPLASH_FALLBACK_MS = 4000

/**
 * Releases a splash held by `preventSplashAutoHide`.
 *
 * The start screen releases it through its own `SplashInsetsGate` once the
 * native safe-area padding is live. Routes without a gate (deep links that skip
 * the start screen) release right away, and the timeout covers everything else.
 */
export const useSplashRelease = (): void => {
  const pathname = usePathname()

  useEffect(() => {
    if (GATED_PATHS.has(pathname)) return

    hideSplashScreen()
  }, [pathname])

  useEffect(() => {
    const timer = setTimeout(hideSplashScreen, SPLASH_FALLBACK_MS)

    return () => clearTimeout(timer)
  }, [])
}

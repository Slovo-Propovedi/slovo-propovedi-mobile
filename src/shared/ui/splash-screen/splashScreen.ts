import * as SplashScreen from 'expo-splash-screen'
import { getSplashState, markSplashReleased } from './splashState'

// Native splash colors configured in app.config.ts (`expo-splash-screen`):
// light uses the brand orange, dark uses pure black.
const SPLASH_BACKGROUND_COLORS = {
  dark: '#000000',
  light: '#f16031',
} as const

type SplashColorScheme = keyof typeof SPLASH_BACKGROUND_COLORS

/**
 * Background behind the held splash, matching the native splash of that scheme.
 * @param colorScheme - System color scheme, or `null` while unavailable.
 * @returns Opaque splash background color.
 */
export const getSplashBackgroundColor = (
  colorScheme: null | SplashColorScheme | undefined,
): string =>
  colorScheme === 'dark' ? SPLASH_BACKGROUND_COLORS.dark : SPLASH_BACKGROUND_COLORS.light

// A splash failure is cosmetic: swallow it instead of surfacing an app error.

/**
 * Keeps the native splash on screen until `hideSplashScreen`.
 *
 * Call it at module scope of the app entry: it must run before expo-router's
 * own auto-hide (first rendered route and the native `CONTENT_APPEARED` marker)
 * so the splash can cover the first frames of the app.
 */
export const preventSplashAutoHide = (): void => {
  void SplashScreen.preventAutoHideAsync().catch(() => undefined)
}

/**
 * Releases the native splash and flips the root backdrop back to the theme.
 * Stays idempotent: the first caller wins and later calls no-op.
 */
export const hideSplashScreen = (): void => {
  if (getSplashState().released) return

  markSplashReleased()
  void SplashScreen.hideAsync().catch(() => undefined)
}

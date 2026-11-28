import * as SplashScreen from 'expo-splash-screen'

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
 * Releases the native splash. Idempotent on the native side, so the first
 * caller (a screen's gate or the fallback timer) wins and later calls no-op.
 */
export const hideSplashScreen = (): void => {
  void SplashScreen.hideAsync().catch(() => undefined)
}

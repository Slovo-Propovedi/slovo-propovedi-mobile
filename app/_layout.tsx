import { reatomContext } from '@reatom/npm-react'
import { type SuspenseFallbackProps } from 'expo-router'
import { useEffect } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context'
import { watchSessionExpiry } from 'entities/auth'
import { fetchMyFeatureFlags, hydrateCachedFeatureFlags } from 'entities/feature-flags'
import { loadHistoryAction } from 'entities/listening-history'
import {
  cleanupOrphanedDownloads,
  hydrateOfflineRegistry,
  loadSermonCachingEnabled,
  reEnqueuePartialDownloads,
  resumeAudioManifestMigration,
} from 'entities/offline-cache'
import { initializePlayer, scheduleStartupGuardReset } from 'entities/player'
import { loadSearchHistoryAction } from 'entities/search-history'
import { hydrateCachedSections } from 'entities/section'
import { ensureIosWebShellClass } from 'shared/lib/hooks/ensureIosWebShellClass'
import { ctx } from 'shared/lib/reatom-ctx'
import { initServerUrlAction, loadHapticsEnabled, loadToursDisabled } from 'shared/model'
import { reportError } from 'shared/model/error-dialog'
import { ErrorBoundary, GlobalErrorHandler } from 'shared/ui/error-dialog'
import { useKeyboardBottomInsetSync } from 'shared/ui/layout'
import { COLORS, NavThemeProvider, ThemeProvider, useTheme } from 'shared/ui/theme'
import RootLayout from './_RootLayout'

/**
 * Fallback component shown while the root layout's route content is loading via Suspense.
 * @param _props - Standard Suspense fallback props (unused).
 */
export function SuspenseFallback(_props: SuspenseFallbackProps) {
  const { currentTheme } = useTheme()

  return (
    <View style={{ ...styles.container, backgroundColor: currentTheme.background }}>
      <ActivityIndicator size='large' color={COLORS.primary} />
    </View>
  )
}

// One provider above the router, on every platform. expo-router mounts its own with
// `initialMetrics: undefined` (frozen zeros on web), so its first render has no insets;
// a parent provider seeded with the native window snapshot (`initialWindowMetrics`)
// makes children render with the real values immediately, and the router's provider
// inherits them until its own events arrive. Screens then apply the safe area natively
// (`SafeAreaView`), which cancels a stale-inset frame in pre-draw — no cold-start jump
// and no rotation shift. On web `initialWindowMetrics` is null (the provider's default)
// and the probe fills the measured `env(safe-area-inset-*)` right after mount; Expo's
// SSR-hydration caution about a second web provider does not apply, as the web build is
// a client-only SPA, not a streamed server render.
const RootLayoutWithProvider = () => {
  useKeyboardBottomInsetSync()
  useEffect(ensureIosWebShellClass, [])

  return (
    <reatomContext.Provider value={ctx}>
      <ThemeProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <ErrorBoundary>
            <NavThemeProvider>
              <GlobalErrorHandler />
              <SafeAreaProvider initialMetrics={initialWindowMetrics}>
                <RootLayout />
              </SafeAreaProvider>
            </NavThemeProvider>
          </ErrorBoundary>
        </GestureHandlerRootView>
      </ThemeProvider>
    </reatomContext.Provider>
  )
}

// Restore the player FIRST so the mini pill has a track on its first frame: the
// offline housekeeping used to serialize a multi-step startup ahead of the
// visible chrome. The caching setting still loads BEFORE the restore — the
// restore enqueues background caching through the queue gate, and with the
// default `true` a cold start would start a download despite the setting off.
// Housekeeping then sweeps orphaned legacy .mp3.part files, verifies legacy
// web-cache entries, hydrates the offline registry and re-enqueues stale
// .cache.mp3 partials; re-enqueueing after the restore keeps the current
// track's partial alive for an offline resolve (a same-URL enqueue joins the
// existing queue entry). Each step is isolated: a failure must not abort the
// chain (otherwise cold start silently leaves currentAudio empty), and the
// terminal catch reports any rejection that still escapes.
void loadSermonCachingEnabled(ctx)
  .catch(error => console.error('[startup] caching setting load failed:', error))
  .then(() => initializePlayer())
  .catch(error => console.error('[startup] player restore failed:', error))
  .then(() => cleanupOrphanedDownloads())
  .catch(error => console.error('[audio-cache] orphan cleanup failed:', error))
  .then(() => resumeAudioManifestMigration())
  .catch(error => console.error('[audio-cache] manifest migration failed:', error))
  .then(() => hydrateOfflineRegistry(ctx))
  .catch(error => console.error('[startup] offline registry hydration failed:', error))
  .then(() => reEnqueuePartialDownloads(ctx))
  .catch(error => {
    console.error('[startup] chain failed:', error)
    reportError(error, 'Ошибка при инициализации приложения')
  })
scheduleStartupGuardReset()
// The watcher lives for the whole process: a revoked session (refresh rejected)
// must drop the stale authenticated shell even before /admin is opened.
watchSessionExpiry(ctx)
void initServerUrlAction(ctx)
void loadHapticsEnabled(ctx)
void loadToursDisabled(ctx)
void loadHistoryAction(ctx)
void loadSearchHistoryAction(ctx)
void hydrateCachedSections(ctx)
void hydrateCachedFeatureFlags(ctx).then(() => fetchMyFeatureFlags(ctx))

export default RootLayoutWithProvider

const styles = {
  container: {
    alignItems: 'center' as const,
    flex: 1,
    justifyContent: 'center' as const,
  },
}

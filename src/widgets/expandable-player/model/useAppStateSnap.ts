import { useEffect } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { expandGestureActiveSv } from './expandGestureActivity'

/**
 * Snap progress on foreground resume — cancels any in-flight withTiming
 * and forces the shared value onto the UI thread, killing stale
 * mid-animation values that can desync after a long background (Issue #61).
 * @param expanded - Whether the player is currently in expanded (fullscreen) state.
 * @param progress - Shared value tracking expand/collapse animation progress (0 = mini, 1 = full).
 * @param onSnap - Optional settle notification: the snap leaves progress at rest.
 */
export const useAppStateSnap = (
  expanded: boolean,
  progress: SharedValue<number>,
  onSnap?: () => void,
) => {
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState !== 'active') return
      // A held drag owns the flight until its own finalize settles it.
      if (expandGestureActiveSv.value) return
      progress.value = expanded ? 1 : 0
      onSnap?.()
    }

    const subscription = AppState.addEventListener('change', handleAppStateChange)

    return () => {
      subscription.remove()
    }
  }, [expanded, onSnap, progress])
}

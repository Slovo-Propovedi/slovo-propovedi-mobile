import { useLayoutEffect, useSyncExternalStore } from 'react'
import { Platform } from 'react-native'
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context'
import { isIOSUserAgent } from '../../../lib/hooks/isIOSUserAgent'
import { BAR_BOTTOM_INSET_MIN, getBarBottomPadding, IOS_WEB_ISLANDS_GAP } from '../bottomBarLayout'

// The nav-bar height does not change across rotations, so the last non-zero
// delivery is kept for the lifetime of the app. That keeps both goals: the
// chrome clears the system bar on 3-button and gesture navigation (Issue #105),
// while the transient zero wave of the two-wave inset stream (system bars
// hidden, rotation handoff) cannot drop it onto the bar — the latched value
// stays constant per rotation, so the derived tab-bar height still never
// settles a step after the first frame. Seeded from the window snapshot so the
// first render already clears the bar when one is available. The latch is
// monotonic: it never decreases, so a navigation-mode change (3-button ↔
// gesture) mid-process only takes effect after an app restart.
let latchedBottomInset = initialWindowMetrics?.insets.bottom ?? 0
const latchListeners = new Set<() => void>()

const subscribeToLatch = (listener: () => void): (() => void) => {
  latchListeners.add(listener)

  return () => {
    latchListeners.delete(listener)
  }
}

const getLatchedBottomInset = (): number => latchedBottomInset

const latchBottomInset = (bottomInset: number): void => {
  if (bottomInset <= latchedBottomInset) return

  latchedBottomInset = bottomInset
  latchListeners.forEach(listener => listener())
}

/** Test isolation only: clears the module latch so cases start from a fresh seed. */
export const resetLatchedBottomInset = (): void => {
  latchedBottomInset = initialWindowMetrics?.insets.bottom ?? 0
}

/**
 * Bottom padding of the floating chrome (islands row, search pill, fullscreen
 * player controls).
 *
 * Native: the last non-zero bottom-inset delivery, at least
 * `BAR_BOTTOM_INSET_MIN`, so the chrome sits above the system navigation bar and
 * keeps that height across rotations. The latch lands in a layout effect (before
 * paint) and never gates the first render — the floor applies until the first
 * non-zero delivery.
 *
 * Web: unchanged — the visible bottom gap mirrors the expanded chrome's side
 * insets (uniform frame around the floating chrome, issue #154), while a larger
 * real inset (installed PWA safe-area line) still wins. On iOS web the shell is
 * `100lvh` (full physical screen, via the `ios-web` class from
 * ensureIosWebShellClass) — the earlier dvh shortfall is what letterboxed the
 * page — so only the islands' breathing gap remains and the probe is ignored
 * (it double-counts the OS band whenever it reports one).
 */
export const useBarBottomPadding = (): number => {
  const { bottom } = useSafeAreaInsets()
  const latchedBottom = useSyncExternalStore(subscribeToLatch, getLatchedBottomInset)
  const isWeb = Platform.OS === 'web'

  useLayoutEffect(() => {
    if (isWeb) return

    latchBottomInset(bottom)
  }, [bottom, isWeb])

  if (!isWeb) return Math.max(BAR_BOTTOM_INSET_MIN, latchedBottom)

  if (isIOSUserAgent()) return IOS_WEB_ISLANDS_GAP

  return getBarBottomPadding(bottom)
}

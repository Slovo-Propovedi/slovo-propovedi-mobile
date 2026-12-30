import { useEffect } from 'react'
import { Keyboard, type KeyboardEvent, Platform } from 'react-native'
import { makeMutable, type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { getEffectiveKeyboardLift } from './keyboardLiftSuppression'
import { getVisualViewportBottomBand } from './visualViewportKeyboardBand'

/**
 * Bottom band (dp) the floating bottom chrome compensates by lifting — the
 * shared input of every bottom-chrome wrapper (tab bar, search island, mini
 * player). Only the web visual-viewport sync feeds it: on native the window
 * keeps its full height under the IME (`windowSoftInputMode=pan`), so the
 * chrome stays anchored at the bottom under the keyboard and typing screens
 * scroll their focused input above it instead.
 *
 * On web this shared value covers both the stale-toolbar band (iOS browsers can
 * re-expand the toolbar without shrinking the layout viewport) and the keyboard
 * on iOS Safari/PWA (visualViewport shrinks while innerHeight stays — previously
 * unhandled on web). Android/desktop browsers resize innerHeight for the
 * keyboard, so the band stays 0 there and nothing changes.
 */
export const keyboardBottomInsetSv = makeMutable(0)

/**
 * Height (dp) of the on-screen keyboard/bottom occlusion used as the scroll
 * padding source (`KeyboardInsetPadding`): a focused input inside a scroll
 * container needs this much extra range to scroll above the IME. Fed on native
 * by Keyboard show/hide events, on web by the same visual-viewport band as the
 * chrome lift. Zero when nothing occludes the bottom.
 */
export const keyboardScrollInsetSv = makeMutable(0)

/**
 * Applies a keyboard height to the scroll padding inset. Native keyboard events
 * can carry an unusable height (floating/undocked keyboards); the last valid
 * height is kept instead of collapsing the padding.
 * @param height - Keyboard height reported by the native event.
 */
const applyKeyboardHeight = (height: number) => {
  if (!Number.isFinite(height) || height < 0) return

  keyboardScrollInsetSv.value = height
}

const handleKeyboardShow = (event: KeyboardEvent) => {
  applyKeyboardHeight(event.endCoordinates.height)
}

const handleKeyboardHide = () => applyKeyboardHeight(0)

const syncVisualViewportInset = () => {
  const band = getVisualViewportBottomBand()
  keyboardBottomInsetSv.value = band
  keyboardScrollInsetSv.value = band
}

/**
 * Lifts a floating chrome wrapper above the on-screen occlusion. Applied to the
 * outer wrapper of every bottom-chrome layer, so the islands track the browser
 * keyboard/toolbar frame by frame instead of being covered by it. Native keeps
 * `keyboardBottomInsetSv` at zero (the chrome stays parked at the bottom), and
 * the lift also collapses to zero while the search route suppresses it
 * (`setKeyboardLiftSuppressed`).
 *
 * An optional chrome-shift offset is composed into the SAME transform: a second
 * `translateY` style entry would replace the keyboard lift on the native/web
 * style resolution instead of adding to it.
 * @param chromeShiftTranslateYSv - Layout-shift slide (dp) to add to the lift.
 */
export const useKeyboardLiftStyle = (chromeShiftTranslateYSv?: SharedValue<number>) =>
  useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          getEffectiveKeyboardLift(keyboardBottomInsetSv.value) +
          (chromeShiftTranslateYSv?.value ?? 0),
      },
    ],
  }))

/**
 * Keeps the bottom-occlusion shared values in sync. Mounted once at the app
 * root, right above the bottom chrome.
 *
 * Native uses Keyboard show/hide events and only feeds the scroll padding
 * (`keyboardScrollInsetSv`): the window keeps its height under the IME, and the
 * chrome stays put. Web syncs both the chrome lift band and the scroll padding
 * from visualViewport so iOS browser toolbar/keyboard occlusion is compensated
 * live; browsers without visualViewport keep the current layout behavior.
 */
export const useKeyboardBottomInsetSync = () => {
  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.visualViewport) return

      syncVisualViewportInset()
      const viewport = window.visualViewport
      viewport.addEventListener?.('resize', syncVisualViewportInset)
      viewport.addEventListener?.('scroll', syncVisualViewportInset)
      window.addEventListener?.('resize', syncVisualViewportInset)

      return () => {
        viewport.removeEventListener?.('resize', syncVisualViewportInset)
        viewport.removeEventListener?.('scroll', syncVisualViewportInset)
        window.removeEventListener?.('resize', syncVisualViewportInset)
      }
    }

    const showSubscription = Keyboard.addListener('keyboardDidShow', handleKeyboardShow)
    const hideSubscription = Keyboard.addListener('keyboardDidHide', handleKeyboardHide)

    return () => {
      showSubscription.remove()
      hideSubscription.remove()
    }
  }, [])
}

import { Gesture, type GestureType } from 'react-native-gesture-handler'
import { type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { resolvePullGesturePhase } from './searchPillInput'
import { isSearchPillRevealPull } from './searchPillStretch'

interface PullRevealGestureParams {
  isPullActive: SharedValue<boolean>
  isRevealed: SharedValue<boolean>
  previousOffset: SharedValue<number>
  revealAfterDelay: () => void
  scrollY: SharedValue<number>
  touchStartY: SharedValue<number>
}

/**
 * Pull-to-reveal gesture for the in-flow search pill, the sole reveal input: a
 * manual-activation pan over the list starts only when the list is at its top
 * and the user drags downward. The gesture is measurement-only: it never moves
 * the content, and crossing the threshold commits the reveal, which the JS side
 * flips visible after a fixed pause. Momentum scroll events cannot re-activate
 * it because a pan only starts from touches, not from the list's inertia.
 * @param params - Reveal state, the list offset and the delayed reveal handoff.
 * @param params.isPullActive - Set while the gesture owns the pull phase.
 * @param params.isRevealed - Whether the pill reveal is committed.
 * @param params.previousOffset - Scroll bookkeeping mirror, kept fresh so the
 *   first scroll event after the handoff cannot compute a stale velocity.
 * @param params.revealAfterDelay - JS-side delayed binary reveal.
 * @param params.scrollY - Live list offset, read on the UI thread.
 * @param params.touchStartY - Absolute Y of the touch-down, per gesture.
 * @returns The pan gesture to attach over the scrolling list.
 */
export const createPullRevealGesture = ({
  isPullActive,
  isRevealed,
  previousOffset,
  revealAfterDelay,
  scrollY,
  touchStartY,
}: PullRevealGestureParams): GestureType =>
  Gesture.Pan()
    .manualActivation(true)
    .onTouchesDown((event, manager) => {
      'worklet'
      touchStartY.value = event.allTouches[0]?.absoluteY ?? 0
      if (resolvePullGesturePhase({ deltaY: 0, offsetY: scrollY.value }) === 'fail') manager.fail()
    })
    .onTouchesMove((event, manager) => {
      'worklet'
      const touch = event.allTouches[0]
      if (!touch) return

      const phase = resolvePullGesturePhase({
        deltaY: touch.absoluteY - touchStartY.value,
        offsetY: scrollY.value,
      })

      if (phase === 'activate') manager.activate()
      else if (phase === 'fail') manager.fail()
    })
    .onStart(() => {
      'worklet'
      isPullActive.value = true
      previousOffset.value = scrollY.value
    })
    .onUpdate(event => {
      'worklet'
      if (isRevealed.value) return
      if (!isSearchPillRevealPull(event.translationY)) return

      isRevealed.value = true
      scheduleOnRN(revealAfterDelay)
    })
    .onFinalize(() => {
      'worklet'
      isPullActive.value = false
      previousOffset.value = scrollY.value
    })

import { Gesture, type GestureType } from 'react-native-gesture-handler'
import { type SharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { resolvePullGesturePhase } from './searchPillInput'
import {
  getContentPullTranslation,
  isSearchPillRevealPull,
  SEARCH_PILL_HEIGHT,
  SEARCH_PILL_SETTLE_CONFIG,
} from './searchPillStretch'

interface PullRevealGestureParams {
  /** Downward content translation (dp) driven by the damped pull. */
  contentPull: SharedValue<number>
  /** Whether the playlist has no sermons; an empty list has nothing to search. */
  isListEmpty: SharedValue<boolean>
  isPullActive: SharedValue<boolean>
  isRevealed: SharedValue<boolean>
  previousOffset: SharedValue<number>
  /** Cover top reserve: the translation ceiling that keeps the gap filled. */
  reserve: number
  /** Rendered search-pill height: 0 hidden, animated to full on completion. */
  revealHeight: SharedValue<number>
  scrollY: SharedValue<number>
  setVisible: (isVisible: boolean) => void
  touchStartY: SharedValue<number>
}

/**
 * Pull-to-reveal gesture for the in-flow search pill, the sole reveal input: a
 * manual-activation pan over the list starts only when the list is at its top
 * and the user drags downward. The drag itself shows no pill: the pull only
 * moves the hero and the sermon rows down together within the cover's top
 * reserve. Crossing the completion threshold grows the field's rendered height
 * from zero to full with a non-oscillating timing config and freezes the
 * content pose where the pull left it: while the field is open the hero and
 * rows keep the pulled-down pose, and only the scroll collapse settles them
 * back to rest. Releasing below completion never starts a reveal and settles
 * the content translation back to rest. Momentum cannot activate the pan, so
 * inertia never reveals.
 * @param params - Reveal state, the pull progress consumers and the list offset.
 * @param params.contentPull - Downward content translation driven by the pull.
 * @param params.isListEmpty - Whether the playlist has no sermons; blocks the pull.
 * @param params.isPullActive - Set while the gesture owns the pull phase.
 * @param params.isRevealed - Whether the pill reveal is committed.
 * @param params.previousOffset - Scroll bookkeeping mirror, kept fresh so the
 *   first scroll event after the handoff cannot compute a stale velocity.
 * @param params.reserve - Cover top reserve, capping the content translation.
 * @param params.revealHeight - Rendered pill height, grown on completion.
 * @param params.scrollY - Live list offset, read on the UI thread.
 * @param params.setVisible - JS-side visible flag setter.
 * @param params.touchStartY - Absolute Y of the touch-down, per gesture.
 * @returns The pan gesture to attach over the scrolling list.
 */
export const createPullRevealGesture = ({
  contentPull,
  isListEmpty,
  isPullActive,
  isRevealed,
  previousOffset,
  reserve,
  revealHeight,
  scrollY,
  setVisible,
  touchStartY,
}: PullRevealGestureParams): GestureType =>
  Gesture.Pan()
    .manualActivation(true)
    .onTouchesDown((event, manager) => {
      'worklet'
      touchStartY.value = event.allTouches[0]?.absoluteY ?? 0
      if (
        resolvePullGesturePhase({
          deltaY: 0,
          isListEmpty: isListEmpty.value,
          offsetY: scrollY.value,
        }) === 'fail'
      )
        manager.fail()
    })
    .onTouchesMove((event, manager) => {
      'worklet'
      const touch = event.allTouches[0]
      if (!touch) return

      const phase = resolvePullGesturePhase({
        deltaY: touch.absoluteY - touchStartY.value,
        isListEmpty: isListEmpty.value,
        offsetY: scrollY.value,
      })

      if (phase === 'activate') manager.activate()
      else if (phase === 'fail') manager.fail()
    })
    .onStart(() => {
      'worklet'
      if (isListEmpty.value) return
      isPullActive.value = true
      previousOffset.value = scrollY.value
    })
    .onUpdate(event => {
      'worklet'
      if (isListEmpty.value || isRevealed.value) return

      const pull = event.translationY
      contentPull.value = getContentPullTranslation(pull, reserve)

      if (!isSearchPillRevealPull(pull)) return

      isRevealed.value = true
      // The shape itself grows downward from zero height; nothing is shown
      // during the drag, so this is the only reveal animation.
      revealHeight.value = withTiming(SEARCH_PILL_HEIGHT, SEARCH_PILL_SETTLE_CONFIG)
      // Freeze the hero and the rows at the pulled-down pose: the field opens
      // over the cover exactly as it looked when the pill appeared. The collapse
      // path in the scroll handler is the one that settles the content back to
      // rest.
      scheduleOnRN(setVisible, true)
    })
    .onFinalize(() => {
      'worklet'
      isPullActive.value = false
      previousOffset.value = scrollY.value
      if (isRevealed.value) return

      if (contentPull.value > 0) contentPull.value = withTiming(0, SEARCH_PILL_SETTLE_CONFIG)
    })

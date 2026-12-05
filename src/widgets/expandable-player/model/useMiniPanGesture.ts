import { Dimensions } from 'react-native'
import { Gesture } from 'react-native-gesture-handler'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { getExpandedRestingBottom } from '../lib/getExpandedRestingBottom'
import { settleProgress } from './settleProgress'

// Velocity threshold for fast swipe detection
const VELOCITY_THRESHOLD = 500

// Progress threshold for snap decision
const SNAP_THRESHOLD = 0.3

interface UseMiniPanGestureParams {
  /** Called when gesture decides to open the player. */
  isWideLayout: boolean
  onOpen?: () => void
  /** Called on the first drag frame, before `onOpen` can flip the atom. */
  onPreMount?: () => void
  /** Called when a pre-mounting drag ends or cancels. */
  onPreMountEnd?: () => void
  /** Shared progress value (0 = collapsed, 1 = expanded). */
  progress: SharedValue<number>
  /** Measured tab bar height used to compute the mini player bottom offset. */
  tabBarHeight: number
  /** The chrome's bottom padding, the wide pill's rest line. */
  wideBottomInset: number
}

/**
 * Creates a pan gesture that ONLY responds to swipe-up.
 * Used for mini player to expand on upward swipe.
 * Taps pass through to onPress handler.
 * @param params - The parameters object.
 * @param params.isWideLayout - Whether the wide layout applies.
 * @param params.onOpen - Called when gesture decides to open the player.
 * @param params.onPreMount - Called on the first drag frame, before `onOpen` can flip the atom.
 * @param params.onPreMountEnd - Called when a pre-mounting drag ends without opening.
 * @param params.progress - Shared progress value (0 = collapsed, 1 = expanded).
 * @param params.tabBarHeight - Measured tab bar height.
 * @param params.wideBottomInset - The chrome's bottom padding, the wide pill's rest line.
 */
export const useMiniPanGesture = ({
  isWideLayout,
  onOpen,
  onPreMount,
  onPreMountEnd,
  progress,
  tabBarHeight,
  wideBottomInset,
}: UseMiniPanGestureParams) => {
  // One-shot latch: the content pre-mount must fire on the first drag frame
  // only, never once per frame. Reset on activation so a new drag pre-mounts
  // again after a cancelled one.
  const preMountFired = useSharedValue(false)
  const finishPreMount = () => {
    'worklet'
    if (!preMountFired.value) return
    preMountFired.value = false
    if (onPreMountEnd) scheduleOnRN(onPreMountEnd)
  }
  // Distance from the screen bottom to the expanded pill's real resting edge, so
  // a full swipe-up lands exactly on the expanded bar state. The height is read
  // at call time (the gesture is rebuilt on every render), so a rotation or a
  // split-screen resize cannot leave the drag distance on the launch height.
  const dragDistance =
    Dimensions.get('window').height -
    getExpandedRestingBottom(tabBarHeight, isWideLayout, wideBottomInset)

  return Gesture.Pan()
    .activeOffsetY(-10) // Only activate when swiping UP 10px (negative Y)
    .failOffsetY(5) // Fail immediately if swiping down more than 5px
    .onStart(() => {
      'worklet'
      preMountFired.value = false
    })
    .onUpdate(e => {
      'worklet'
      // translationY is negative when swiping up; dragging back below the start
      // point (positive) must not paint the sheet, so the ramp floors at 0.
      const normalizedProgress = Math.max(0, -e.translationY) / dragDistance
      // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional .value mutation in gesture worklet
      progress.value = Math.min(1, normalizedProgress)
      // Mount the fullscreen content while `expanded` is still false, so the
      // growing sheet reveals real content instead of an empty rectangle.
      if (preMountFired.value || progress.value <= 0) return
      preMountFired.value = true
      if (onPreMount) scheduleOnRN(onPreMount)
    })
    .onEnd(e => {
      'worklet'
      const shouldOpen = progress.value >= SNAP_THRESHOLD || e.velocityY < -VELOCITY_THRESHOLD

      settleProgress(progress, shouldOpen ? 1 : 0)
      // On open the atom absorbs the pre-mount (cleared once expanded flips);
      // on a settle back the pre-mount must clear immediately so the content
      // unmounts at collapsed rest instead of lingering (Issue #100).
      if (!shouldOpen) finishPreMount()
      if (shouldOpen && onOpen) scheduleOnRN(onOpen)
    })
    .onFinalize((_e, success) => {
      'worklet'
      // A cancelled gesture never runs onEnd: without settling here the sheet
      // would stay frozen mid-drag. The atom flip stays on the success path.
      if (success) return

      settleProgress(progress, progress.value >= SNAP_THRESHOLD ? 1 : 0)
      finishPreMount()
    })
}

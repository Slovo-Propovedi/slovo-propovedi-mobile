import { Dimensions } from 'react-native'
import { Gesture } from 'react-native-gesture-handler'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { getExpandedRestingBottom } from '../lib/getExpandedRestingBottom'
import { setExpandGestureActive } from './expandGestureActivity'
import { settleProgress } from './settleProgress'

// Velocity threshold for fast swipe detection
const VELOCITY_THRESHOLD = 500

// Progress threshold for snap decision
const SNAP_THRESHOLD = 0.3

// Upward activation travel (smaller = pill follows the finger sooner). The
// downward fail guard stays symmetric so vertical page scrolling over the pill
// still falls through; the detector wraps only the pill, never the page.
const ACTIVE_OFFSET_Y = -5
const FAIL_OFFSET_Y = 5

interface UseMiniPanGestureParams {
  /** Called when gesture decides to open the player. */
  isWideLayout: boolean
  onOpen?: () => void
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
 * @param params.progress - Shared progress value (0 = collapsed, 1 = expanded).
 * @param params.tabBarHeight - Measured tab bar height.
 * @param params.wideBottomInset - The chrome's bottom padding, the wide pill's rest line.
 */
export const useMiniPanGesture = ({
  isWideLayout,
  onOpen,
  progress,
  tabBarHeight,
  wideBottomInset,
}: UseMiniPanGestureParams) => {
  // Distance from the screen bottom to the expanded pill's real resting edge, so
  // a full swipe-up lands exactly on the expanded bar state. The height is read
  // at call time (the gesture is rebuilt on every render), so a rotation or a
  // split-screen resize cannot leave the drag distance on the launch height.
  const dragDistance =
    Dimensions.get('window').height -
    getExpandedRestingBottom(tabBarHeight, isWideLayout, wideBottomInset)
  const startTouchY = useSharedValue(0)
  const primaryTouchId = useSharedValue<null | number>(null)

  return Gesture.Pan()
    .activeOffsetY(ACTIVE_OFFSET_Y)
    .failOffsetY(FAIL_OFFSET_Y)
    .onBegin(event => {
      'worklet'
      startTouchY.value = event.absoluteY
    })
    .onTouchesDown(event => {
      'worklet'
      if (primaryTouchId.value !== null) return
      const touch = event.changedTouches[0]
      primaryTouchId.value = touch?.id ?? null
      if (touch) startTouchY.value = touch.absoluteY
    })
    .onStart(() => {
      'worklet'
      setExpandGestureActive(true)
    })
    .onUpdate(e => {
      'worklet'
      // Measure total travel from touch-down absoluteY: RNGH resets pan
      // translation at activation, so translationY would drop the activation
      // travel and leave the sheet lagging behind the finger. Dragging back
      // below the start point floors at 0.
      const dragTranslationY = e.absoluteY - startTouchY.value
      const normalizedProgress = Math.max(0, -dragTranslationY) / dragDistance
      // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional drag write in gesture worklet
      progress.value = Math.min(1, normalizedProgress)
    })
    .onEnd(e => {
      'worklet'
      const shouldOpen = progress.value >= SNAP_THRESHOLD || e.velocityY < -VELOCITY_THRESHOLD

      settleProgress(progress, shouldOpen ? 1 : 0)
      // The atom flip owns the fullscreen mount and the release animation; the
      // drag itself never schedules a React commit mid-gesture.
      if (shouldOpen && onOpen) scheduleOnRN(onOpen)
    })
    .onFinalize((_e, success) => {
      'worklet'
      primaryTouchId.value = null
      setExpandGestureActive(false)
      // A cancelled gesture never runs onEnd: without settling here the sheet
      // would stay frozen mid-drag. Settle to the nearest rest, and when that
      // rest is fullscreen flip the expanded atom with it so the app state
      // never stays collapsed behind a fullscreen sheet.
      if (success) return
      const shouldOpen = progress.value >= SNAP_THRESHOLD

      settleProgress(progress, shouldOpen ? 1 : 0)
      if (shouldOpen && onOpen) scheduleOnRN(onOpen)
    })
}

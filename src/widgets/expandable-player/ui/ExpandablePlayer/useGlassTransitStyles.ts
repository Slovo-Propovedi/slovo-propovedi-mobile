import { useLayoutEffect } from 'react'
import { type ViewStyle } from 'react-native'
import {
  type AnimatedStyle,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated'
import { getEffectiveKeyboardLift, keyboardBottomInsetSv } from 'shared/ui/layout'
import { getFlightSheetRect } from '../../lib/getFlightSheetRect'
import { getPillTuckScreenY } from '../../lib/pillGroupPose'
import { usePillTuckDrivers } from '../../lib/usePillTuckDrivers'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { type ContainerViewProps } from './ContainerViewProps'

const asNumber = (value: unknown): number => (typeof value === 'number' ? value : 0)

interface GlassTransitStylesInput {
  /** Expand/collapse progress (0 = mini pill, 1 = fullscreen). */
  progress: ContainerViewProps['progress']
  /** Committed settled layout of the glass layer (shadow-tree base). */
  restingGlassStyle: ContainerViewProps['collapsedGlassStyle']
  /** Measured height of the floating tab row. */
  tabBarHeight: number
}

/**
 * Animated styles of the resting hardware-blur glass. The static base layout is
 * the committed resting pose (`restingGlassStyle`) and is adopted on the UI
 * thread the moment the bar/sheet sits on a settled endpoint (the live rect IS
 * the resting pose there), so the handover needs no React settle commit. Every
 * in-flight frame moves the layer on a compositor transform only (translate in
 * screen dp + per-axis scale from the shared flight rect, origin top left; the
 * corner radius stays the base radius), so the substrate tracks the pill content
 * without per-frame layout props, corner-radius outline rewrites or BlurView
 * resize.
 * @param input - Transit style input.
 * @param input.progress - Expand/collapse progress shared value.
 * @param input.restingGlassStyle - Committed settled layout of the glass layer.
 * @param input.tabBarHeight - Measured height of the floating tab row.
 */
export const useGlassTransitStyles = ({
  progress,
  restingGlassStyle,
  tabBarHeight,
}: GlassTransitStylesInput): {
  baseLayoutStyle: AnimatedStyle<ViewStyle>
  transitStyle: AnimatedStyle<ViewStyle>
} => {
  const channels = useExpandFlightGeometry()
  const { focusProgress, pillShift } = usePillTuckDrivers(tabBarHeight)
  const baseHeight = useSharedValue(asNumber(restingGlassStyle.height))
  const baseLeft = useSharedValue(asNumber(restingGlassStyle.left))
  const baseRadius = useSharedValue(asNumber(restingGlassStyle.borderTopLeftRadius))
  const baseTop = useSharedValue(asNumber(restingGlassStyle.top))
  const baseWidth = useSharedValue(asNumber(restingGlassStyle.width))
  // Heal tick: a React commit re-applies the settled shadow-tree style (the
  // previous bar pose while the morph runs) and drops the animated transform;
  // re-running the worklets after every commit re-asserts the live base and
  // transform over it (same pre-paint heal contract as Issue #63).
  const reapplyTick = useSharedValue(0)

  useLayoutEffect(() => {
    reapplyTick.value += 1
  })

  useAnimatedReaction(
    () => {
      const p = progress.value
      const bar = channels.barProgress.value
      const atRest = (p === 0 || p === 1) && (bar === 0 || bar === 1)

      return atRest ? getFlightSheetRect(p, channels) : null
    },
    rect => {
      if (rect === null) return

      baseHeight.value = rect.height
      baseLeft.value = rect.left
      baseRadius.value = rect.borderRadius
      baseTop.value = rect.top
      baseWidth.value = rect.width
    },
    [channels, progress],
  )

  // Static base layout: runs only when the base pose changes (or on a commit heal tick).
  const baseLayoutStyle = useAnimatedStyle(() => {
    void reapplyTick.value
    const radius = baseRadius.value

    return {
      borderBottomLeftRadius: radius,
      borderBottomRightRadius: radius,
      borderTopLeftRadius: radius,
      borderTopRightRadius: radius,
      height: baseHeight.value,
      left: baseLeft.value,
      top: baseTop.value,
      width: baseWidth.value,
    }
  })
  // Per-frame transit: compositor transform only.
  const transitStyle = useAnimatedStyle(() => {
    void reapplyTick.value
    const p = progress.value
    const rect = getFlightSheetRect(p, channels)
    const width = baseWidth.value
    const height = baseHeight.value
    const tuckY = getPillTuckScreenY(focusProgress.value, pillShift.value, p)
    const lift = p > 0 ? 0 : getEffectiveKeyboardLift(keyboardBottomInsetSv.value)
    const scaleX = width > 0 ? rect.width / width : 1
    const scaleY = height > 0 ? rect.height / height : 1

    return {
      transform: [
        { translateX: rect.left - baseLeft.value },
        { translateY: rect.top - baseTop.value + tuckY + lift },
        { scaleX },
        { scaleY },
      ],
    }
  })

  return { baseLayoutStyle, transitStyle }
}

import { StyleSheet, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, useAnimatedStyle } from 'react-native-reanimated'
import { searchFocusMorphDriver } from 'widgets/search-island/@x/morphDrivers'
import { GlassSurface, usePageBlurTarget } from 'shared/ui'
import { getEffectiveKeyboardLift, keyboardBottomInsetSv } from 'shared/ui/layout'
import { getFlightSheetRect } from '../../lib/getFlightSheetRect'
import { MINI_PILL_TUCK_DISTANCE } from '../../lib/getMiniPlayerGeometry'
import { useMiniPillShiftTranslateY } from '../../lib/useMiniPillShiftTranslateY'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { miniPillOpacitySv } from '../../model/miniPillFade'
import { type ContainerViewProps } from './ContainerViewProps'

/**
 * Resting hardware-blur glass (shared `GlassSurface` + BlurView) on the
 * committed settled layout. The layout is restated for the live bar morph on
 * the UI-thread worklet path (`getFlightSheetRect` over the shared flight
 * channels), so the substrate moves with the pill content frame-for-frame
 * instead of waiting for the settled React resting layout; the crossfade
 * opacity swaps it out for the flight glass surface while the sheet is moving.
 * @param root0 - Blur glass props.
 * @param root0.blurOpacityStyle - Crossfade opacity (1 at settled rest, 0 in flight).
 * @param root0.isLight - Active theme for the shared glass recipe.
 * @param root0.progress - Expand/collapse progress (tuck + keyboard-lift gates).
 * @param root0.restingGlassStyle - Committed settled layout of the glass layer.
 * @param root0.styles - Player style sheet.
 * @param root0.tabBarHeight - Measured height of the floating tab row.
 */
export const BlurGlassLayer = ({
  blurOpacityStyle,
  isLight,
  progress,
  restingGlassStyle,
  styles,
  tabBarHeight,
}: {
  blurOpacityStyle: AnimatedStyle<ViewStyle>
  isLight: boolean
  progress: ContainerViewProps['progress']
  restingGlassStyle: ContainerViewProps['collapsedGlassStyle']
  styles: ContainerViewProps['styles']
  tabBarHeight: number
}) => {
  const pageBlurTarget = usePageBlurTarget()
  const focusProgress = searchFocusMorphDriver.progress
  const pillShift = useMiniPillShiftTranslateY(tabBarHeight)
  const channels = useExpandFlightGeometry()
  const sheetStyle = useAnimatedStyle(() => {
    const rect = getFlightSheetRect(progress.value, channels)

    return {
      borderBottomLeftRadius: rect.borderRadius,
      borderBottomRightRadius: rect.borderRadius,
      borderTopLeftRadius: rect.borderRadius,
      borderTopRightRadius: rect.borderRadius,
      height: rect.height,
      left: rect.left,
      top: rect.top,
      width: rect.width,
    }
  })
  const tuckStyle = useAnimatedStyle(() => {
    const p = progress.value
    const tuckY = (MINI_PILL_TUCK_DISTANCE * focusProgress.value + pillShift.value) * (1 - p)

    return {
      opacity: p > 0 ? 1 : miniPillOpacitySv.value,
      transform: [{ translateY: tuckY }],
    }
  })
  // Keyboard lift stays a pure transform (no layout props) while collapsed.
  const liftStyle = useAnimatedStyle(() => {
    const lift = progress.value > 0 ? 0 : getEffectiveKeyboardLift(keyboardBottomInsetSv.value)

    return { transform: [{ translateY: lift === 0 ? 0 : lift }] }
  })
  const radius = restingGlassStyle.borderTopLeftRadius

  return (
    <Animated.View
      pointerEvents='none'
      style={[styles.blurGlassLayer, sheetStyle, restingGlassStyle, blurOpacityStyle, liftStyle]}
    >
      <Animated.View pointerEvents='none' style={[StyleSheet.absoluteFill, tuckStyle]}>
        <GlassSurface
          isLight={isLight}
          blurTarget={pageBlurTarget}
          key={isLight ? 'light' : 'dark'}
          radius={typeof radius === 'number' ? radius : 0}
        />
      </Animated.View>
    </Animated.View>
  )
}

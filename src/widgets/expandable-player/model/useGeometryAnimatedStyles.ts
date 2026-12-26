import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { getIsWideLayoutSync } from 'shared/ui/layout'
import { getFlightTransformStyle } from '../lib/getFlightTransformStyle'
import { getMiniBarStyle } from '../lib/getMiniBarStyle'
import { type ExpandFlightGeometry } from './expandFlightContext'

interface GeometryAnimatedStylesInput {
  /** Shared pre-paint channels every flight layer derives from. */
  flightGeometry: ExpandFlightGeometry
  /** Alternating ±0.01dp heal tick (Issue #63), written by `forceGeometryReapply`. */
  geometryReapplyTick: SharedValue<number>
  progress: SharedValue<number>
}

/**
 * Animated geometry styles of the content container, the SVG flight glass and
 * the mini pill, derived from the SAME shared pre-paint window channels as the
 * persistent cover and pill-content ride (`flightGeometry`). The container and
 * the flight glass share one transform worklet source and therefore move in
 * lockstep on the transform fast path; neither carries per-frame layout props.
 * The mini pill remains layout-positioned.
 * @param input - Shared flight channels, heal tick and expand progress.
 * @param input.flightGeometry - Shared pre-paint geometry channels.
 * @param input.geometryReapplyTick - Alternating heal tick for the Issue #63 re-apply channel.
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const useGeometryAnimatedStyles = ({
  flightGeometry,
  geometryReapplyTick,
  progress,
}: GeometryAnimatedStylesInput) => {
  const {
    barProgress,
    contentWidthShared,
    forceWide,
    fullScreenHeightShared,
    screenWidthShared,
    tabBarHeightShared,
    wideBottomInsetShared,
  } = flightGeometry
  const containerStyle = useAnimatedStyle(() =>
    getFlightTransformStyle(progress.value, flightGeometry, geometryReapplyTick),
  )
  const flightGlassStyle = useAnimatedStyle(() =>
    getFlightTransformStyle(progress.value, flightGeometry, geometryReapplyTick),
  )
  const miniBarStyle = useAnimatedStyle(() => {
    // Same heal channel as the container: a tick write re-runs this worklet and
    // re-applies the pill's geometry natively, so a post-measurement correction
    // (the collapsed row's 80→102dp) cannot be dropped or overwritten. The
    // alternating ±0.01dp offset defeats no-diff skip; `- reapply` moves the pill
    // in the same screen direction as the container's transform translate.
    const reapply = geometryReapplyTick.value % 2 === 1 ? 0.01 : -0.01
    const isWideLayout = getIsWideLayoutSync(
      screenWidthShared.value,
      fullScreenHeightShared.value,
      forceWide,
    )
    const style = getMiniBarStyle({
      barProgress: isWideLayout ? 0 : barProgress.value,
      contentWidth: contentWidthShared.value,
      fullScreenHeight: fullScreenHeightShared.value,
      isWideLayout,
      screenWidth: screenWidthShared.value,
      tabBarHeight: tabBarHeightShared.value,
      wideBottomInset: wideBottomInsetShared.value,
    })

    return { ...style, bottom: style.bottom - reapply }
  })

  return { containerStyle, flightGlassStyle, miniBarStyle }
}

import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { getIsWideLayoutSync } from 'shared/ui/layout'
import { getContainerGeometryStyle } from '../lib/getContainerGeometryStyle'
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
 * Animated geometry styles of the container and the mini pill, derived from the
 * SAME shared pre-paint window channels as the persistent cover and pill-content
 * ride (`flightGeometry`). The wide-layout flag is self-derived inside each
 * worklet from those channels, never captured from React, so a layout flip is
 * visible on the very next frame. In the wide layout the bottom-bar morph is
 * pinned to the expanded pose: the tab island sits at the top, so the pill
 * never folds into a bottom row.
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
  const containerStyle = useAnimatedStyle(() => {
    // Register dependency: any write to geometryReapplyTick re-runs this worklet,
    // re-applying all returned props natively — the heal channel for Issue #63.
    // Alternating sign (±0.01dp) defeats no-diff skip while keeping the offset
    // permanently bounded — no monotonic accumulation.
    const reapply = geometryReapplyTick.value % 2 === 1 ? 0.01 : -0.01
    const isWideLayout = getIsWideLayoutSync(
      screenWidthShared.value,
      fullScreenHeightShared.value,
      forceWide,
    )
    // Interpolates from the CURRENT mini geometry (expanded or collapsed pill),
    // so expanding out of the collapsed bottom line stays continuous.
    const style = getContainerGeometryStyle({
      barProgress: isWideLayout ? 0 : barProgress.value,
      contentWidth: contentWidthShared.value,
      fullScreenHeight: fullScreenHeightShared.value,
      isWideLayout,
      progress: progress.value,
      screenWidth: screenWidthShared.value,
      tabBarHeight: tabBarHeightShared.value,
      wideBottomInset: wideBottomInsetShared.value,
    })

    return {
      ...style,
      top: style.top + reapply,
    }
  })
  const miniBarStyle = useAnimatedStyle(() => {
    // Same heal channel as the container: a tick write re-runs this worklet and
    // re-applies the pill's geometry natively, so a post-measurement correction
    // (the collapsed row's 80→102dp) cannot be dropped or overwritten. The
    // alternating ±0.01dp offset defeats no-diff skip; `- reapply` moves the pill
    // in the same screen direction as the container's `top + reapply`, and the
    // collapsed container shares the pill's rect, so the guard then heals both.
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

  return { containerStyle, miniBarStyle }
}

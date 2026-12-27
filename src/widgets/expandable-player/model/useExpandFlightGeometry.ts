import { useMemo } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import { oneLineBarMorphDriver } from 'widgets/tab-bar/@x/morph'
import { useLayoutEffectSharedValue } from 'shared/lib/hooks/useLayoutEffectSharedValue'
import { isTVPlatform, useNonTouchPlatform } from 'shared/lib/tv'
import { type ExpandFlightGeometry } from './expandFlightContext'
import { useGeometrySharedValues } from './useGeometrySharedValues'
import { type usePlayerViewport } from './usePlayerViewport'
import { useTabBarHeightShared } from './useTabBarHeightShared'

interface UseExpandFlightGeometryInput {
  contentWidth: number
  fontScale: number
  fullScreenHeight: number
  geometryReapplyTick: SharedValue<number>
  insets: ReturnType<typeof usePlayerViewport>['insets']
  screenWidth: number
  tabBarHeight: number
  wideBottomInset: number
}

/**
 * Owns the ONE set of pre-paint geometry channels every expand-flight layer
 * reads (container geometry, persistent cover, pill-content ride). Dimensions
 * and the tab-row height are mirrored in layout effects so the worklets land
 * in the same commit as the committed resting layer; the returned object is
 * memoized by channel identity so worklet closures stay stable across renders.
 * @param input - Render-time geometry and tab-row height to mirror.
 * @param input.contentWidth - Chrome content width the compact pill is sized from.
 * @param input.fontScale - OS font scale used by the fullscreen middle-area seed.
 * @param input.fullScreenHeight - Full device window (viewport) height.
 * @param input.geometryReapplyTick - Alternating heal tick bumped on resizes.
 * @param input.insets - Rotation-fresh safe-area insets paired with the viewport.
 * @param input.screenWidth - Live window width.
 * @param input.tabBarHeight - Measured height of the floating tab row.
 * @param input.wideBottomInset - Chrome bottom padding, the wide pill's rest line.
 */
export const useExpandFlightGeometry = ({
  contentWidth,
  fontScale,
  fullScreenHeight,
  geometryReapplyTick,
  insets,
  screenWidth,
  tabBarHeight,
  wideBottomInset,
}: UseExpandFlightGeometryInput): ExpandFlightGeometry => {
  const { contentWidthShared, fullScreenHeightShared, screenWidthShared } = useGeometrySharedValues(
    {
      contentWidth,
      fullScreenHeight,
      geometryReapplyTick,
      screenWidth,
    },
  )
  const tabBarHeightShared = useTabBarHeightShared(tabBarHeight)
  const leftInsetShared = useLayoutEffectSharedValue(insets.left)
  const rightInsetShared = useLayoutEffectSharedValue(insets.right)
  const topInsetShared = useLayoutEffectSharedValue(insets.top)
  const fontScaleShared = useLayoutEffectSharedValue(fontScale)
  const wideBottomInsetShared = useLayoutEffectSharedValue(wideBottomInset)
  const barProgress = oneLineBarMorphDriver.progress
  const forceWide = isTVPlatform()
  const nonTouch = useNonTouchPlatform()

  return useMemo(
    () => ({
      barProgress,
      contentWidthShared,
      fontScaleShared,
      forceWide,
      fullScreenHeightShared,
      leftInsetShared,
      nonTouch,
      rightInsetShared,
      screenWidthShared,
      tabBarHeightShared,
      topInsetShared,
      wideBottomInsetShared,
    }),
    [
      barProgress,
      contentWidthShared,
      fontScaleShared,
      forceWide,
      fullScreenHeightShared,
      leftInsetShared,
      nonTouch,
      rightInsetShared,
      screenWidthShared,
      tabBarHeightShared,
      topInsetShared,
      wideBottomInsetShared,
    ],
  )
}

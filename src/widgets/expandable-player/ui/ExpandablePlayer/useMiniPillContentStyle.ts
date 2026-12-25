import { Dimensions, useWindowDimensions } from 'react-native'
import {
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated'
import { oneLineBarMorphDriver } from 'widgets/tab-bar/@x/morph'
import { isTVPlatform } from 'shared/lib/tv'
import { getIsWideLayoutSync, useBarBottomPadding, useLayoutBaseWidth } from 'shared/ui/layout'
import { getExpandArtworkFlight } from '../../lib/expandArtworkFlight'
import { getExpandArtworkSheetRide } from '../../lib/expandArtworkStage'
import { getExpandPillContentOpacity } from '../../lib/expandStages'
import { useGeometrySharedValues } from '../../model/useGeometrySharedValues'
import { useTabBarHeightShared } from '../../model/useTabBarHeightShared'
import { getFullscreenArtworkSize } from '../FullscreenContent/expandedLayoutStyles'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getMiniArtworkCenterXOffset, getMiniArtworkSize } from './miniArtworkSlot'

/**
 * Early smooth fade of the mini pill's own title/transport while the expanding
 * sheet takes over, plus the same sheet-ride translate the cover uses in phase 1
 * so both move as one composition. Reverses on collapse.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param tabBarHeight - Measured height of the floating tab row.
 */
export const useMiniPillContentStyle = (progress: SharedValue<number>, tabBarHeight: number) => {
  const { fontScale, height: windowHeight, width: windowWidth } = useWindowDimensions()
  const bottomPadding = useBarBottomPadding()
  const contentWidth = useLayoutBaseWidth()
  const reducedMotion = useReducedMotion()
  const forceWide = isTVPlatform()
  const geometryReapplyTick = useSharedValue(0)
  const barProgress = oneLineBarMorphDriver.progress
  const fullScreenHeight = Math.min(Dimensions.get('screen').height, windowHeight)
  const { contentWidthShared, fullScreenHeightShared, screenWidthShared } = useGeometrySharedValues(
    {
      contentWidth,
      fullScreenHeight,
      geometryReapplyTick,
      screenWidth: windowWidth,
    },
  )
  const tabBarHeightShared = useTabBarHeightShared(tabBarHeight)

  return useAnimatedStyle(() => {
    const screenWidth = screenWidthShared.value
    const fullScreenHeightValue = fullScreenHeightShared.value
    const isWideLayout = getIsWideLayoutSync(screenWidth, fullScreenHeightValue, forceWide)
    const middleAreaHeight = getFullscreenMiddleArea(
      { height: fullScreenHeightValue, width: screenWidth },
      bottomPadding,
      fontScale,
    ).height
    const flight = getExpandArtworkFlight({
      barProgress: barProgress.value,
      contentWidth: contentWidthShared.value,
      fullScreenHeight: fullScreenHeightValue,
      fullSize: getFullscreenArtworkSize(screenWidth),
      isWideLayout,
      middleAreaHeight,
      miniCenterXOffset: getMiniArtworkCenterXOffset(isWideLayout),
      miniSize: getMiniArtworkSize(isWideLayout),
      screenWidth,
      tabBarHeight: tabBarHeightShared.value,
      wideBottomInset: bottomPadding,
    })
    const p = progress.value

    return {
      opacity: getExpandPillContentOpacity(p, reducedMotion),
      transform: [{ translateY: getExpandArtworkSheetRide(p, flight) }],
    }
  })
}

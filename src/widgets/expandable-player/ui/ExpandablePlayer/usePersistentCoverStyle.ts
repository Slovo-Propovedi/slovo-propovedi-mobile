import { useAtom } from '@reatom/npm-react'
import { Dimensions, useWindowDimensions } from 'react-native'
import {
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated'
import { searchFocusMorphDriver } from 'widgets/search-island/@x/morphDrivers'
import { oneLineBarMorphDriver } from 'widgets/tab-bar/@x/morph'
import { isTVPlatform } from 'shared/lib/tv'
import { getIsWideLayoutSync, useBarBottomPadding, useLayoutBaseWidth } from 'shared/ui/layout'
import { getExpandArtworkFlight } from '../../lib/expandArtworkFlight'
import { getExpandArtworkPose } from '../../lib/expandArtworkStage'
import { MINI_PILL_TUCK_DISTANCE } from '../../lib/getMiniPlayerGeometry'
import { useMiniPillShiftTranslateY } from '../../lib/useMiniPillShiftTranslateY'
import { miniPillOpacitySv } from '../../model/miniPillFade'
import { queueMorphActiveSv } from '../../model/queueMorphActive'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { useGeometrySharedValues } from '../../model/useGeometrySharedValues'
import { useTabBarHeightShared } from '../../model/useTabBarHeightShared'
import { getFullscreenArtworkSize } from '../FullscreenContent/expandedLayoutStyles'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getMiniArtworkCenterXOffset, getMiniArtworkSize } from './miniArtworkSlot'

/**
 * Animated pose and render-time layer frame of the persistent cover. Window
 * geometry reaches the worklet through the pre-paint shared-value channels, so
 * a rotation updates the animated layer in the same commit.
 * @param input - Cover state and measured tab-row height.
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param input.tabBarHeight - Measured height of the floating tab row.
 */
export const usePersistentCoverStyle = ({
  progress,
  tabBarHeight,
}: {
  progress: SharedValue<number>
  tabBarHeight: number
}) => {
  const { fontScale, height: windowHeight, width: windowWidth } = useWindowDimensions()
  const bottomPadding = useBarBottomPadding()
  const contentWidth = useLayoutBaseWidth()
  const reducedMotion = useReducedMotion()
  const [showDetails] = useAtom(showDetailsAtom)
  const [showPlaylist] = useAtom(showPlaylistAtom)
  const forceWide = isTVPlatform()
  const geometryReapplyTick = useSharedValue(0)
  // Shared values only: driver objects carry the Reatom atom Worklets freezes.
  const barProgress = oneLineBarMorphDriver.progress
  const focusProgress = searchFocusMorphDriver.progress
  const pillShift = useMiniPillShiftTranslateY(tabBarHeight)
  const fullScreenHeight = Math.min(Dimensions.get('screen').height, windowHeight)
  const fullSize = getFullscreenArtworkSize(windowWidth)
  const middleArea = getFullscreenMiddleArea(
    { height: fullScreenHeight, width: windowWidth },
    bottomPadding,
    fontScale,
  )
  const { contentWidthShared, fullScreenHeightShared, screenWidthShared } = useGeometrySharedValues(
    {
      contentWidth,
      fullScreenHeight,
      geometryReapplyTick,
      screenWidth: windowWidth,
    },
  )
  const tabBarHeightShared = useTabBarHeightShared(tabBarHeight)
  const isHiddenMode = showDetails || showPlaylist

  const poseStyle = useAnimatedStyle(() => {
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
    const pose = getExpandArtworkPose(p, flight, reducedMotion)
    const tuckY = (MINI_PILL_TUCK_DISTANCE * focusProgress.value + pillShift.value) * (1 - p)
    const hidden = isHiddenMode || (queueMorphActiveSv.value && p >= 1)

    return {
      borderRadius: pose.radius,
      opacity: hidden ? 0 : p > 0 ? 1 : miniPillOpacitySv.value,
      transform: [
        { translateX: pose.translateX },
        { translateY: pose.translateY + tuckY },
        { scale: pose.scale },
      ],
    }
  })

  return {
    frame: {
      height: fullSize,
      left: (windowWidth - fullSize) / 2,
      top: (middleArea.height - fullSize) / 2,
      width: fullSize,
    },
    poseStyle,
  }
}

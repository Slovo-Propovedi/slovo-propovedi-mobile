import { useAtom } from '@reatom/npm-react'
import { Dimensions, useWindowDimensions } from 'react-native'
import { type SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated'
import { searchFocusMorphDriver } from 'widgets/search-island/@x/morphDrivers'
import { useBarBottomPadding } from 'shared/ui/layout'
import { getExpandArtworkLocalPose } from '../../lib/expandArtworkLocalPose'
import { MINI_PILL_TUCK_DISTANCE } from '../../lib/getMiniPlayerGeometry'
import { useMiniPillShiftTranslateY } from '../../lib/useMiniPillShiftTranslateY'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { miniPillOpacitySv } from '../../model/miniPillFade'
import { queueMorphActiveSv } from '../../model/queueMorphActive'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { getFullscreenArtworkSize } from '../FullscreenContent/expandedLayoutStyles'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getExpandArtworkFlightFromChannels } from './getExpandArtworkFlightFromChannels'

/**
 * Animated pose and render-time layer frame of the persistent cover. Flight
 * geometry comes from the SAME shared pre-paint channels the container and the
 * pill-content ride read, so every layer stays on one path at any drag speed.
 * The pose is converted per axis into container-local coordinates: the cover's
 * rendered body is the fullscreen slot's frame inside the scaled container.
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
  const reducedMotion = useReducedMotion()
  const [showDetails] = useAtom(showDetailsAtom)
  const [showPlaylist] = useAtom(showPlaylistAtom)
  const channels = useExpandFlightGeometry()
  // Shared values only: driver objects carry the Reatom atom Worklets freezes.
  const focusProgress = searchFocusMorphDriver.progress
  const pillShift = useMiniPillShiftTranslateY(tabBarHeight)
  const fullScreenHeight = Math.min(Dimensions.get('screen').height, windowHeight)
  const fullSize = getFullscreenArtworkSize(windowWidth)
  const middleArea = getFullscreenMiddleArea(
    { height: fullScreenHeight, width: windowWidth },
    bottomPadding,
    fontScale,
  )
  const isHiddenMode = showDetails || showPlaylist

  const poseStyle = useAnimatedStyle(() => {
    const flight = getExpandArtworkFlightFromChannels(channels)
    const p = progress.value
    const tuckY = (MINI_PILL_TUCK_DISTANCE * focusProgress.value + pillShift.value) * (1 - p)
    const pose = getExpandArtworkLocalPose(p, flight, channels, reducedMotion, tuckY)
    const hidden = isHiddenMode || (queueMorphActiveSv.value && p >= 1)

    return {
      borderRadius: pose.radius,
      opacity: hidden ? 0 : p > 0 ? 1 : miniPillOpacitySv.value,
      transform: [
        { translateX: pose.translateX },
        { translateY: pose.translateY },
        { scaleX: pose.scaleX },
        { scaleY: pose.scaleY },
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

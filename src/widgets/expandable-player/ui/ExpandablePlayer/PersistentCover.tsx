import { useAtom } from '@reatom/npm-react'
import { Dimensions, StyleSheet, useWindowDimensions } from 'react-native'
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import { searchFocusMorphDriver } from 'widgets/search-island/@x/morphDrivers'
import { oneLineBarMorphDriver } from 'widgets/tab-bar/@x/morph'
import { type AudioPlayerData } from 'entities/sermon'
import { useBarBottomPadding, useIsWideLayout, useLayoutBaseWidth } from 'shared/ui/layout'
import { RADIUSES } from 'shared/ui/theme'
import { getExpandArtworkFlight } from '../../lib/expandArtworkFlight'
import { getExpandArtworkPose } from '../../lib/expandArtworkStage'
import { MINI_PILL_TUCK_DISTANCE } from '../../lib/getMiniPlayerGeometry'
import { useMiniPillShiftTranslateY } from '../../lib/useMiniPillShiftTranslateY'
import { miniPillOpacitySv } from '../../model/miniPillFade'
import { queueMorphActiveSv } from '../../model/queueMorphActive'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { ArtworkSquare } from '../FullscreenContent/ArtworkSquare'
import { getFullscreenArtworkSize } from '../FullscreenContent/expandedLayoutStyles'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getMiniArtworkCenterXOffset, getMiniArtworkSize } from './miniArtworkSlot'

/**
 * The single continuously mounted artwork instance of the mini pill → fullscreen
 * flight: it lives inside the expanding sheet container (growing clip + sheet
 * coordinates), paints the pill's cover at the collapsed rest, rides the sheet
 * at mini size until the screen middle, then arcs to the cover slot with an
 * ease-in scale. Never unmounts across the flight (no instance swap / decode
 * flash); the queue and details surfaces temporarily hide it.
 * @param root0 - Cover props.
 * @param root0.audio - Current sermon backing the artwork.
 * @param root0.backgroundColor - Cover palette colour painted under the image.
 * @param root0.blurhash - Resolved artwork BlurHash while the image decodes.
 * @param root0.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param root0.tabBarHeight - Measured height of the floating tab row.
 */
export const PersistentCover = ({
  audio,
  backgroundColor,
  blurhash,
  progress,
  tabBarHeight,
}: {
  audio: AudioPlayerData
  backgroundColor?: string
  blurhash?: null | string
  progress: SharedValue<number>
  tabBarHeight: number
}) => {
  const { fontScale, height: windowHeight, width: windowWidth } = useWindowDimensions()
  const bottomPadding = useBarBottomPadding()
  const contentWidth = useLayoutBaseWidth()
  const isWideLayout = useIsWideLayout()
  const reducedMotion = useReducedMotion()
  const [showDetails] = useAtom(showDetailsAtom)
  const [showPlaylist] = useAtom(showPlaylistAtom)
  // Shared values only: driver objects carry the Reatom atom Worklets freezes.
  const barProgress = oneLineBarMorphDriver.progress
  const focusProgress = searchFocusMorphDriver.progress
  const pillShift = useMiniPillShiftTranslateY(tabBarHeight)
  const fullScreenHeight = Math.min(Dimensions.get('screen').height, windowHeight)
  const middleArea = getFullscreenMiddleArea(
    { height: fullScreenHeight, width: windowWidth },
    bottomPadding,
    fontScale,
  )
  const fullSize = getFullscreenArtworkSize(windowWidth)
  const miniSize = getMiniArtworkSize(isWideLayout)
  const miniCenterXOffset = getMiniArtworkCenterXOffset(isWideLayout)
  const isHiddenMode = showDetails || showPlaylist

  const poseStyle = useAnimatedStyle(() => {
    const flight = getExpandArtworkFlight({
      barProgress: barProgress.value,
      contentWidth,
      fullScreenHeight,
      fullSize,
      isWideLayout,
      middleAreaHeight: middleArea.height,
      miniCenterXOffset,
      miniSize,
      screenWidth: windowWidth,
      tabBarHeight,
      wideBottomInset: bottomPadding,
    })
    const p = progress.value
    const pose = getExpandArtworkPose(p, flight, reducedMotion)
    const focus = focusProgress.value
    const tuckY = (MINI_PILL_TUCK_DISTANCE * focus + pillShift.value) * (1 - p)
    const hidden = isHiddenMode || queueMorphActiveSv.value

    return {
      opacity: hidden ? 0 : p > 0 ? 1 : miniPillOpacitySv.value,
      transform: [
        { translateX: pose.translateX },
        { translateY: pose.translateY + tuckY },
        { scale: pose.scale },
      ],
    }
  })

  return (
    <Animated.View
      pointerEvents='none'
      style={[
        styles.layer,
        {
          height: fullSize,
          left: (windowWidth - fullSize) / 2,
          top: (middleArea.height - fullSize) / 2,
          width: fullSize,
        },
        poseStyle,
      ]}
    >
      <ArtworkSquare audio={audio} blurhash={blurhash} backgroundColor={backgroundColor} />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  layer: {
    borderRadius: RADIUSES.slider,
    overflow: 'hidden',
    position: 'absolute',
  },
})

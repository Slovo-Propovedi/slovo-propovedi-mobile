import { StyleSheet } from 'react-native'
import Animated, { type SharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { ArtworkSquare } from '../FullscreenContent/ArtworkSquare'
import { usePersistentCoverStyle } from './usePersistentCoverStyle'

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
  const { frame, poseStyle } = usePersistentCoverStyle({ progress, tabBarHeight })

  return (
    <Animated.View
      pointerEvents='none'
      accessibilityElementsHidden
      style={[styles.layer, frame, poseStyle]}
      importantForAccessibility='no-hide-descendants'
    >
      <ArtworkSquare audio={audio} blurhash={blurhash} backgroundColor={backgroundColor} />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  layer: {
    overflow: 'hidden',
    position: 'absolute',
  },
})

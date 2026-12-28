import { StyleSheet, View } from 'react-native'
import Animated, { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { ArtworkSquare } from '../FullscreenContent/ArtworkSquare'
import { usePersistentCoverStyle } from './usePersistentCoverStyle'

/**
 * The single continuously mounted artwork instance of the mini pill →
 * fullscreen → queue flight: it lives inside the expanding sheet container
 * (growing clip + sheet coordinates), paints the pill's cover at the collapsed
 * rest, rides the sheet at mini size until the screen middle, arcs to the
 * cover slot with an ease-in scale, then shrinks and flies to the compact
 * queue cover slot while following the queue scroll (clipped under the panel
 * edge). Never unmounts across the flight or the queue morph; the details
 * overlay temporarily hides it.
 * @param root0 - Cover props.
 * @param root0.audio - Current sermon backing the artwork.
 * @param root0.backgroundColor - Cover palette colour painted under the image.
 * @param root0.blurhash - Resolved artwork BlurHash while the image decodes.
 * @param root0.isQueueSurface - Whether the queue surface owns the clip window.
 * @param root0.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param root0.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param root0.tabBarHeight - Measured height of the floating tab row.
 */
export const PersistentCover = ({
  audio,
  backgroundColor,
  blurhash,
  isQueueSurface = false,
  morphProgress,
  progress,
  tabBarHeight,
}: {
  audio: AudioPlayerData
  backgroundColor?: string
  blurhash?: null | string
  isQueueSurface?: boolean
  morphProgress?: SharedValue<number>
  progress: SharedValue<number>
  tabBarHeight: number
}) => {
  const zeroMorph = useSharedValue(0)
  const { clipTop, frame, poseStyle } = usePersistentCoverStyle({
    isQueueSurface,
    morphProgress: morphProgress ?? zeroMorph,
    progress,
    tabBarHeight,
  })

  return (
    <View
      pointerEvents='none'
      accessibilityElementsHidden
      importantForAccessibility='no-hide-descendants'
      style={[styles.clipWindow, { top: isQueueSurface ? clipTop : 0 }]}
    >
      <Animated.View style={[styles.layer, frame, poseStyle]}>
        <ArtworkSquare audio={audio} blurhash={blurhash} backgroundColor={backgroundColor} />
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  clipWindow: {
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
  },
  layer: {
    overflow: 'hidden',
    position: 'absolute',
  },
})

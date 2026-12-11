import { StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { CoverImage } from 'shared/ui'
import { RADIUSES } from 'shared/ui/theme'
import { getMorphArtworkGeometry, type MorphRect } from '../../lib/getMorphPoses'
import { type MorphFallbackSlots } from './morphFallbackSlots'

/**
 * Single shared artwork instance of the cover ↔ queue morph. It sits above both
 * views and its square frame interpolates between the two measured placeholder
 * slots; until a slot is measured the static fallback keeps the frame on the
 * real layout (no NaN, no zero-size flash).
 * @param root0 - Layer props.
 * @param root0.audio - Current sermon backing the artwork.
 * @param root0.blurhash - Cover BlurHash while the image decodes.
 * @param root0.coverRect - Measured cover slot, in middle-area coordinates.
 * @param root0.fallback - Static slot geometry used before measurement.
 * @param root0.listRect - Measured compact queue slot, same coordinates.
 * @param root0.progress - Shared morph progress (0 = cover, 1 = list).
 */
export const MorphArtworkLayer = ({
  audio,
  blurhash,
  coverRect,
  fallback,
  listRect,
  progress,
}: {
  audio: AudioPlayerData
  blurhash?: null | string
  coverRect: SharedValue<MorphRect>
  fallback: MorphFallbackSlots
  listRect: SharedValue<MorphRect>
  progress: SharedValue<number>
}) => {
  const style = useAnimatedStyle(() => {
    const from = coverRect.value.size > 0 ? coverRect.value : fallback.cover
    const to = listRect.value.size > 0 ? listRect.value : fallback.list
    const geometry = getMorphArtworkGeometry(from, to, progress.value)

    return {
      height: geometry.size,
      left: geometry.left,
      top: geometry.top,
      width: geometry.size,
    }
  })

  return (
    <Animated.View pointerEvents='none' style={[styles.layer, style]}>
      {/* Downscaling is off: the morph may only resize the frame, never
          re-decode and blank the already-painted cover mid-flight. */}
      <CoverImage
        eager
        transition={0}
        uri={audio.artwork}
        blurhash={blurhash}
        allowDownscaling={false}
        style={StyleSheet.absoluteFill}
      />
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

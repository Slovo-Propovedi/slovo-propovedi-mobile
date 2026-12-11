import { StyleSheet, type ViewStyle } from 'react-native'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { CoverImage } from 'shared/ui'
import { RADIUSES } from 'shared/ui/theme'
import { getMorphArtworkGeometry, type MorphRect } from '../../lib/getMorphPoses'
import { type MorphFallbackSlots } from './morphFallbackSlots'

/**
 * Single shared artwork instance of the cover ↔ queue morph. It stays mounted
 * at BOTH rest states and during the flight, driven by the morph progress that
 * already rests at 0/1, so the painted cover never unmounts at a boundary and
 * no fresh (skeleton) instance flashes at the animation start or end. Its square
 * frame interpolates between the two measured placeholder slots; until a slot is
 * measured the static fallback keeps the frame on the real layout.
 * @param root0 - Layer props.
 * @param root0.audio - Current sermon backing the artwork.
 * @param root0.backgroundColor - Cover palette colour painted under the image.
 * @param root0.blurhash - Cover BlurHash while the image decodes.
 * @param root0.compactStyle - Scroll-driven compact-row fade (list mode only).
 * @param root0.coverRect - Measured cover slot, in middle-area coordinates.
 * @param root0.coverStyle - Staged collapse opacity of the cover group.
 * @param root0.fallback - Static slot geometry used before measurement.
 * @param root0.listRect - Measured compact queue slot, same coordinates.
 * @param root0.progress - Shared morph progress (0 = cover, 1 = list).
 */
export const MorphArtworkLayer = ({
  audio,
  backgroundColor,
  blurhash,
  compactStyle,
  coverRect,
  coverStyle,
  fallback,
  listRect,
  progress,
}: {
  audio: AudioPlayerData
  backgroundColor?: string
  blurhash?: null | string
  compactStyle?: AnimatedStyle<ViewStyle>
  coverRect: SharedValue<MorphRect>
  coverStyle?: AnimatedStyle<ViewStyle>
  fallback: MorphFallbackSlots
  listRect: SharedValue<MorphRect>
  progress: SharedValue<number>
}) => {
  const geometryStyle = useAnimatedStyle(() => {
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
    <Animated.View pointerEvents='none' style={[styles.layer, geometryStyle, coverStyle]}>
      {/* Nested fades compose multiplicatively: the outer view carries the
          collapse opacity, the inner one the compact-row scroll fade. */}
      <Animated.View style={[styles.fill, compactStyle]}>
        {/* Downscaling is off: the morph may only resize the frame, never
            re-decode and blank the already-painted cover mid-flight. */}
        <CoverImage
          eager
          transition={0}
          aspectRatio={1}
          uri={audio.artwork}
          blurhash={blurhash}
          allowDownscaling={false}
          style={[StyleSheet.absoluteFill, backgroundColor ? { backgroundColor } : null]}
        />
      </Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  fill: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  layer: {
    borderRadius: RADIUSES.slider,
    overflow: 'hidden',
    position: 'absolute',
  },
})

import { StyleSheet, View, type ViewStyle } from 'react-native'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { RADIUSES } from 'shared/ui/theme'
import { getMorphArtworkGeometry, type MorphRect } from '../../lib/getMorphPoses'
import { ArtworkSquare } from './ArtworkSquare'
import { type MorphFallbackSlots } from './morphFallbackSlots'

/**
 * Single shared artwork instance of the cover ↔ queue morph. It stays mounted
 * for the whole flight and both rests (cover mode; the queue's rest uses the
 * content-owned slot inside the scrolling list), so the painted cover never
 * re-decodes mid-morph. Its square frame interpolates between the two measured
 * placeholder slots; until a slot is measured the static fallback keeps the
 * frame on the real layout.
 *
 * At the queue side it also follows the frozen list offset: closing the queue
 * while it is scrolled starts the square on the scrolled compact slot and lands
 * it on the cover. That offset only contributes while the morph runs — the list
 * itself is never translated.
 * @param root0 - Layer props.
 * @param root0.audio - Current sermon backing the artwork.
 * @param root0.backgroundColor - Cover palette colour painted under the image.
 * @param root0.blurhash - Cover BlurHash while the image decodes.
 * @param root0.clipTop - Panel clip edge in middle-area coordinates (list mode).
 * @param root0.coverRect - Measured cover slot, in middle-area coordinates.
 * @param root0.coverStyle - Staged collapse opacity of the cover group.
 * @param root0.fallback - Static slot geometry used before measurement.
 * @param root0.listRect - Measured compact queue slot, same coordinates.
 * @param root0.progress - Shared morph progress (0 = cover, 1 = list).
 * @param root0.scrollY - Live list offset, frozen while the morph runs.
 */
export const MorphArtworkLayer = ({
  audio,
  backgroundColor,
  blurhash,
  clipTop,
  coverRect,
  coverStyle,
  fallback,
  listRect,
  progress,
  scrollY,
}: {
  audio: AudioPlayerData
  backgroundColor?: string
  blurhash?: null | string
  clipTop?: number
  coverRect: SharedValue<MorphRect>
  coverStyle?: AnimatedStyle<ViewStyle>
  fallback: MorphFallbackSlots
  listRect: SharedValue<MorphRect>
  progress: SharedValue<number>
  scrollY?: SharedValue<number>
}) => {
  const geometryStyle = useAnimatedStyle(() => {
    const from = coverRect.value.size > 0 ? coverRect.value : fallback.cover
    const to = listRect.value.size > 0 ? listRect.value : fallback.list
    const geometry = getMorphArtworkGeometry(from, to, progress.value)
    // Zero at the cover rest, full list offset at the queue rest: the close
    // morph starts on the scrolled compact slot instead of jumping to the top.
    const listOffset = (scrollY?.value ?? 0) * progress.value

    return {
      height: geometry.size,
      left: geometry.left,
      top: geometry.top - (clipTop ?? 0) - listOffset,
      width: geometry.size,
    }
  })

  const layer = (
    <Animated.View pointerEvents='none' style={[styles.layer, geometryStyle, coverStyle]}>
      <Animated.View style={styles.fill}>
        <ArtworkSquare audio={audio} blurhash={blurhash} backgroundColor={backgroundColor} />
      </Animated.View>
    </Animated.View>
  )

  if (clipTop === undefined) return layer

  return (
    <View pointerEvents='none' style={[styles.clip, { top: clipTop }]}>
      {layer}
    </View>
  )
}

const styles = StyleSheet.create({
  clip: {
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
  },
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

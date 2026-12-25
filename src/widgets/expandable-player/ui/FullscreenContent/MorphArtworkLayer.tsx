import { useCallback, useState } from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { RADIUSES } from 'shared/ui/theme'
import { getExpandArtworkTransform } from '../../lib/expandArtworkStage'
import { getMorphArtworkFrame, type MorphRect } from '../../lib/getMorphPoses'
import { ArtworkSquare } from './ArtworkSquare'
import { useExpandStaging } from './expandStagingContext'
import { type MorphFallbackSlots } from './morphFallbackSlots'

/**
 * Single shared artwork instance of the cover ↔ queue morph: mounted at the
 * cover rest and for the whole flight, with its square frame interpolating
 * between the two measured placeholder slots. The wrapper stays anchored on
 * the panel clip edge so toggling the overflow never shifts the layer frame.
 * @param root0 - Layer props.
 * @param root0.audio - Current sermon backing the artwork.
 * @param root0.backgroundColor - Cover palette colour painted under the image.
 * @param root0.blurhash - Cover BlurHash while the image decodes.
 * @param root0.clipped - Whether the panel clip cuts the layer (list mode).
 * @param root0.clipTop - Panel clip edge in middle-area coordinates.
 * @param root0.coverRect - Measured cover slot, in middle-area coordinates.
 * @param root0.coverStyle - Staged collapse opacity of the cover group.
 * @param root0.fallback - Static slot geometry used before measurement.
 * @param root0.listRect - Measured compact queue slot, same coordinates.
 * @param root0.progress - Shared morph progress (0 = cover, 1 = list).
 * @param root0.restingProgress - Committed anchor progress (start of the flight).
 * @param root0.scrollY - Live list offset, frozen while the morph runs.
 */
export const MorphArtworkLayer = ({
  audio,
  backgroundColor,
  blurhash,
  clipped = false,
  clipTop = 0,
  coverRect,
  coverStyle,
  fallback,
  listRect,
  progress,
  restingProgress,
  scrollY,
}: {
  audio: AudioPlayerData
  backgroundColor?: string
  blurhash?: null | string
  clipped?: boolean
  clipTop?: number
  coverRect: SharedValue<MorphRect>
  coverStyle?: AnimatedStyle<ViewStyle>
  fallback: MorphFallbackSlots
  listRect: SharedValue<MorphRect>
  progress: SharedValue<number>
  restingProgress: number
  scrollY?: SharedValue<number>
}) => {
  const [isArtworkPainted, setIsArtworkPainted] = useState(restingProgress !== 1)
  const staging = useExpandStaging()
  // Display and load error both settle the paint gate: an offline or cache-miss
  // cover must open the wrapper instead of leaving the cover slot blank.
  const settleArtwork = useCallback(() => setIsArtworkPainted(true), [])
  const geometryStyle = useAnimatedStyle(() => {
    // Zero at the cover rest, full list offset at the queue rest: the close
    // morph starts on the scrolled compact slot instead of jumping to the top.
    const liveFrom = coverRect.value.size > 0 ? coverRect.value : fallback.cover
    const liveTo = listRect.value.size > 0 ? listRect.value : fallback.list
    const listOffset = (scrollY?.value ?? 0) * progress.value
    const frame = getMorphArtworkFrame(liveFrom, liveTo, progress.value, clipTop, listOffset)

    if (!staging) return frame
    const transform = getExpandArtworkTransform(
      staging.progress.value,
      staging.artworkStart,
      staging.reducedMotion,
    )

    return { ...frame, transform }
  })
  // React-committed resting frame (Issue #63): plain props only, so render
  // never reads a shared value; the animated style interpolates live geometry.
  const restingStyle = getMorphArtworkFrame(
    fallback.cover,
    fallback.list,
    restingProgress,
    clipTop,
    0,
  )

  return (
    <View
      pointerEvents='none'
      style={[
        styles.wrapper,
        { top: clipTop },
        clipped ? styles.clipped : styles.unclipped,
        isArtworkPainted ? null : styles.unpainted,
      ]}
    >
      <Animated.View
        pointerEvents='none'
        style={[styles.layer, geometryStyle, restingStyle, coverStyle]}
      >
        <Animated.View style={styles.fill}>
          <ArtworkSquare
            audio={audio}
            blurhash={blurhash}
            onError={settleArtwork}
            onDisplay={settleArtwork}
            backgroundColor={backgroundColor}
          />
        </Animated.View>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  clipped: { overflow: 'hidden' },
  fill: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  layer: { borderRadius: RADIUSES.slider, overflow: 'hidden', position: 'absolute' },
  unclipped: { overflow: 'visible' },
  unpainted: { opacity: 0 },
  wrapper: { bottom: 0, left: 0, position: 'absolute', right: 0 },
})

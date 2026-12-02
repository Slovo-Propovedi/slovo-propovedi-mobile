import { BlurTargetView, BlurView } from 'expo-blur'
import { useRef } from 'react'
import { StyleSheet, View, type ViewInstance } from 'react-native'
import { CoverImage } from 'shared/ui'

const BLUR_INTENSITY = 70

/**
 * Blurred artwork cover. The upper part stays clear; the info block's gradient
 * ramps over the lower part and across the seam, so the cover itself carries no
 * bottom fade. The blur stack keeps the platform rule from the theme docs: the
 * `BlurView` must be a SIBLING of the `BlurTargetView`, never its child,
 * otherwise the Android 12+ dimezis blur captures itself.
 * @param props - Artwork URI and cover height.
 * @param props.artwork - Artwork URI, or null/undefined without artwork.
 * @param props.height - Cover height in dp.
 */
export const PlaylistHeroCover = ({
  artwork,
  height,
}: {
  artwork: null | string | undefined
  height: number
}) => {
  const blurTargetRef = useRef<ViewInstance>(null)

  return (
    <View style={[styles.cover, { height }]}>
      <BlurTargetView ref={blurTargetRef} style={styles.layer}>
        <CoverImage eager uri={artwork} style={styles.image} />
      </BlurTargetView>
      <BlurView
        tint='dark'
        style={styles.layer}
        intensity={BLUR_INTENSITY}
        blurTarget={blurTargetRef}
        blurMethod='dimezisBlurViewSdk31Plus'
      />
    </View>
  )
}

const styles = StyleSheet.create({
  cover: {
    overflow: 'hidden',
  },
  image: {
    height: '100%',
    width: '100%',
  },
  layer: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
})

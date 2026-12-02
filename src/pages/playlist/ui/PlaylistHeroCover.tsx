import { BlurTargetView, BlurView } from 'expo-blur'
import { useRef } from 'react'
import { StyleSheet, View, type ViewInstance } from 'react-native'
import { CoverImage, DarkScrim } from 'shared/ui'

const BLUR_INTENSITY = 70

/**
 * Blurred artwork cover. The upper part stays clear; the info block's gradient
 * ramps over the lower part and across the seam, so the cover itself carries no
 * bottom fade. The frame is taller than the visible cover by `reserveHeight` and
 * pulled above its layout slot by the same amount, so the extra top band is
 * cropped beyond the screen at rest and slides into view as the pull translates
 * the header down — the visible top edge stays flush and no gap opens above the
 * cover. The blur keeps the neutral `tint='default'`: expo-blur has no
 * tint-free mode, and on iOS `default` and `regular` are the same `.regular`
 * material, while on Android/web `default` adds the lightest neutral haze
 * (`regular` would add a much stronger gray wash). The cover's darkening moved
 * to the shared `DarkScrim` above the blur, the same layer the page background
 * uses. The blur stack keeps the platform rule from the theme docs: the
 * `BlurView` must be a SIBLING of the `BlurTargetView`, never its child,
 * otherwise the Android 12+ dimezis blur captures itself.
 * @param props - Artwork URI, visible cover height and the top pull reserve.
 * @param props.artwork - Artwork URI, or null/undefined without artwork.
 * @param props.height - Visible cover height in dp.
 * @param props.reserveHeight - Cropped top band that fills the pull gap, in dp.
 */
export const PlaylistHeroCover = ({
  artwork,
  height,
  reserveHeight,
}: {
  artwork: null | string | undefined
  height: number
  reserveHeight: number
}) => {
  const blurTargetRef = useRef<ViewInstance>(null)

  return (
    <View style={[styles.cover, { height: height + reserveHeight, marginTop: -reserveHeight }]}>
      <BlurTargetView ref={blurTargetRef} style={styles.layer}>
        <CoverImage eager uri={artwork} style={styles.image} />
      </BlurTargetView>
      <BlurView
        tint='default'
        style={styles.layer}
        intensity={BLUR_INTENSITY}
        blurTarget={blurTargetRef}
        blurMethod='dimezisBlurViewSdk31Plus'
      />
      <DarkScrim />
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

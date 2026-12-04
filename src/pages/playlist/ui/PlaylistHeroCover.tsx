import { StyleSheet, View } from 'react-native'
import { CoverImage } from 'shared/ui'

// Render-time native blur on the cover artwork. expo-image takes the radius in
// points; 24 approximates the visual weight of the old `BlurView` intensity 70
// (heavy). It blurs the artwork pixels themselves, with no tint, overlay or wash,
// so the cover keeps the image's true colors and matches the raw page dominant.
const COVER_BLUR_RADIUS = 24

/**
 * Blurred artwork cover. The artwork is rendered once through `CoverImage` with
 * a native `blurRadius`, so the blur is part of the image paint: there is no
 * `BlurView`, no tint and no darkening scrim above it. The blurred image keeps
 * the artwork's real colors, and the page background / hero gradient use the raw
 * dominant from the same image, so the two match by construction.
 *
 * The frame is taller than the visible cover by `reserveHeight` and pulled above
 * its layout slot by the same amount, so the extra top band is cropped beyond the
 * screen at rest and slides into view as the pull translates the header down —
 * the visible top edge stays flush and no gap opens above the cover. The fallback
 * artwork (`IMAGE_PLACEHOLDER`) goes through the same blur.
 * @param props - Artwork URI, visible cover height and the top pull reserve.
 * @param props.artwork - Artwork URI, or null/undefined without artwork.
 * @param props.blurhash - Playlist cover BlurHash shown while the artwork loads.
 * @param props.height - Visible cover height in dp.
 * @param props.imageHeight - Original cover height; decodes the placeholder at the source aspect.
 * @param props.imageWidth - Original cover width; decodes the placeholder at the source aspect.
 * @param props.reserveHeight - Cropped top band that fills the pull gap, in dp.
 */
export const PlaylistHeroCover = ({
  artwork,
  blurhash,
  height,
  imageHeight,
  imageWidth,
  reserveHeight,
}: {
  artwork: null | string | undefined
  /** Playlist cover BlurHash for the hero while the artwork loads. */
  blurhash?: null | string
  height: number
  /** Original cover height; decodes the placeholder at the source aspect. */
  imageHeight?: null | number
  /** Original cover width; decodes the placeholder at the source aspect. */
  imageWidth?: null | number
  reserveHeight: number
}) => (
  <View style={[styles.cover, { height: height + reserveHeight, marginTop: -reserveHeight }]}>
    <CoverImage
      eager
      uri={artwork}
      blurhash={blurhash}
      style={styles.image}
      imageWidth={imageWidth}
      imageHeight={imageHeight}
      blurRadius={COVER_BLUR_RADIUS}
    />
  </View>
)

const styles = StyleSheet.create({
  cover: {
    overflow: 'hidden',
  },
  image: {
    height: '100%',
    width: '100%',
  },
})

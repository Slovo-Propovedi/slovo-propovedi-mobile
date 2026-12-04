import { StyleSheet, View } from 'react-native'
import { CoverImage } from 'shared/ui'
import { PlaylistHeroGradient } from './PlaylistHeroGradient'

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
 * The page-color fade band (`PlaylistHeroGradient`) lives INSIDE the clipping
 * frame, bottom-anchored: its lower edge is the cover seam, so the artwork
 * crossfades into the page color exactly at its own cutoff.
 *
 * The frame is taller than the visible cover by `reserveHeight` and pulled above
 * its layout slot by the same amount, so the extra top band is cropped beyond the
 * screen at rest and slides into view as the pull translates the header down —
 * the visible top edge stays flush and no gap opens above the cover. The fallback
 * artwork (`IMAGE_PLACEHOLDER`) goes through the same blur.
 *
 * Downscaling is off: the hero is shown large, and a rotation/relayout must only
 * resize the frame. Letting expo-image re-decode at the new size would blank the
 * already-painted bitmap (a white/grey flash) until the new drawable lands.
 * @param props - Artwork URI, visible cover height, top pull reserve and page color.
 * @param props.artwork - Artwork URI, or null/undefined without artwork.
 * @param props.blurhash - Playlist cover BlurHash shown while the artwork loads.
 * @param props.bottomColor - Page background color the fade band blends into.
 * @param props.height - Visible cover height in dp.
 * @param props.imageHeight - Original cover height; decodes the placeholder at the source aspect.
 * @param props.imageWidth - Original cover width; decodes the placeholder at the source aspect.
 * @param props.reserveHeight - Cropped top band that fills the pull gap, in dp.
 */
export const PlaylistHeroCover = ({
  artwork,
  blurhash,
  bottomColor,
  height,
  imageHeight,
  imageWidth,
  reserveHeight,
}: {
  artwork: null | string | undefined
  /** Playlist cover BlurHash for the hero while the artwork loads. */
  blurhash?: null | string
  /** Page background color the fade band blends into at the seam. */
  bottomColor: string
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
      allowDownscaling={false}
      imageHeight={imageHeight}
      blurRadius={COVER_BLUR_RADIUS}
    />
    <PlaylistHeroGradient bottomColor={bottomColor} />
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

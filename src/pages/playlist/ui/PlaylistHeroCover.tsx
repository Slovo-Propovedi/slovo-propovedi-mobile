import { BlurTargetView, BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { useRef } from 'react'
import { StyleSheet, type ViewInstance } from 'react-native'
import Animated from 'react-native-reanimated'
import { CoverImage } from 'shared/ui'
import { type ThemeColors, withAlpha } from 'shared/ui/theme'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'

const BLUR_INTENSITY = 70
const SEAM_HEIGHT = '35%'

/**
 * Blurred artwork cover with a bottom gradient that fades into the dominant
 * artwork colour, so the cover dissolves into the page background with no seam.
 *
 * The blur stack keeps the platform rule from the theme docs: the `BlurView`
 * must be a SIBLING of the `BlurTargetView`, never its child, otherwise the
 * Android 12+ dimezis blur captures itself.
 * @param props - Artwork URI, cover height, palette and theme fallback.
 * @param props.artwork - Artwork URI, or null/undefined without artwork.
 * @param props.height - Cover height in dp.
 * @param props.palette - Artwork palette for the seam color.
 * @param props.theme - Active theme fallback background.
 */
export const PlaylistHeroCover = ({
  artwork,
  height,
  palette,
  theme,
}: {
  artwork: null | string | undefined
  height: number
  palette: ArtworkPaletteResult
  theme: ThemeColors
}) => {
  const blurTargetRef = useRef<ViewInstance>(null)
  const background = palette.dominant ?? theme.background

  return (
    <Animated.View style={[styles.cover, { height }]}>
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
      <LinearGradient
        style={styles.seam}
        pointerEvents='none'
        colors={[withAlpha(background, 0), background]}
      />
    </Animated.View>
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
  seam: {
    bottom: 0,
    height: SEAM_HEIGHT,
    left: 0,
    position: 'absolute',
    right: 0,
  },
})

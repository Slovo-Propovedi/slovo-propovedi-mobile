import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'
import {
  getHeroGradientColors,
  HERO_GRADIENT_END,
  HERO_GRADIENT_FADE_HEIGHT,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_START,
} from '../lib/heroGradient'

const styles = StyleSheet.create({
  // Bottom-anchored inside the cover frame: the band's lower edge sits on the
  // cover seam, so the ramp ends exactly where the artwork ends.
  fadeBand: {
    bottom: 0,
    height: HERO_GRADIENT_FADE_HEIGHT,
    left: 0,
    position: 'absolute',
    right: 0,
  },
})

/**
 * Hero fade band: ONE static layer anchored INSIDE the cover frame, from
 * `HERO_GRADIENT_FADE_HEIGHT` above the seam down to the seam itself. The page
 * color ramps from full transparency at the band's top edge to full opacity at
 * its bottom edge — the cover seam — so the artwork crossfades into the page
 * fill of the same color with no step at the artwork's cutoff. The previous
 * full-zone layer spread the ramp across the title and controls too: the page
 * fill below the seam is already solid, that part of the ramp was invisible,
 * and the seam crossed at ~1/3 opacity clipped the artwork into a hard line.
 * The trade-off from the earlier rework stands: an in-place palette change
 * snaps instead of blending over 200 ms.
 * @param props - Resolved page background color.
 * @param props.bottomColor - Cover bottom-strip color that paints the page and
 *   the band.
 */
export const PlaylistHeroGradient = ({ bottomColor }: { bottomColor: string }) => (
  <LinearGradient
    pointerEvents='none'
    end={HERO_GRADIENT_END}
    style={styles.fadeBand}
    start={HERO_GRADIENT_START}
    locations={HERO_GRADIENT_LOCATIONS}
    colors={getHeroGradientColors(bottomColor)}
  />
)

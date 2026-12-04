import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet } from 'react-native'
import {
  getHeroGradientColors,
  HERO_GRADIENT_END,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
  HERO_GRADIENT_START,
} from '../lib/heroGradient'
const OVERLAP_STYLE = { bottom: -HERO_GRADIENT_OVERLAP } as const

/**
 * Hero info gradient: ONE static layer, transparent at its top edge over the
 * blurred artwork, one uniform ramp of the page color, then a solid tail that
 * sits invisibly on the page fill of the same color. The layer's edges never
 * form a boundary: the top edge is fully transparent, the bottom edge matches
 * the page fill. The previous two-layer color crossfade was removed with this
 * fix: two overlapping semi-transparent gradients double-composited their alpha
 * (steepening the ramp) and left the previous gradient under the new one after
 * a color change, tinting the fade. Trade-off: on an in-place palette change the
 * hero color now snaps instead of blending over 200 ms; a smooth single ramp is
 * worth more than the color-transition animation.
 * @param props - Resolved page background color.
 * @param props.bottomColor - Cover bottom-strip color that paints the page and
 *   the gradient.
 */
export const PlaylistHeroGradient = ({ bottomColor }: { bottomColor: string }) => (
  <LinearGradient
    pointerEvents='none'
    end={HERO_GRADIENT_END}
    start={HERO_GRADIENT_START}
    locations={HERO_GRADIENT_LOCATIONS}
    colors={getHeroGradientColors(bottomColor)}
    style={[StyleSheet.absoluteFill, OVERLAP_STYLE]}
  />
)

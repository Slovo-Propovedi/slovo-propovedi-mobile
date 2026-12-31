import { type PropsWithChildren } from 'react'
import { StyleSheet, View } from 'react-native'
import { PLAYER_CHIP } from '../theme/playerSurfaceAlphas'
import { PLAYER_SIZES, RADIUSES } from '../theme/themed'
import { withAlpha } from '../theme/withAlpha'
import { PLAYER_CONTROL_CHIP_SIZE } from './playerControlChipSize'

// The visible circle barely wraps the glyph; the IconButton around it keeps its
// 48dp touch target, so only the ink is small. Two tones share one pure-white
// base: the always-faint favorites chip and the bolder active-control chip.
const FAVORITE_PADDING = 3

const CHIP_SIZES = {
  control: PLAYER_CONTROL_CHIP_SIZE,
  favorite: PLAYER_SIZES.fullscreenSecondaryIconSize + FAVORITE_PADDING * 2,
} as const

const CHIP_ALPHAS = {
  control: PLAYER_CHIP.activeAlpha,
  favorite: PLAYER_CHIP.favoriteAlpha,
} as const

type ChipVariant = keyof typeof CHIP_SIZES

const centered = (size: number) => ({
  alignItems: 'center' as const,
  height: size,
  justifyContent: 'center' as const,
  width: size,
})

const styles = StyleSheet.create({
  control: {
    ...centered(CHIP_SIZES.control),
    backgroundColor: withAlpha(PLAYER_CHIP.white, CHIP_ALPHAS.control),
    borderRadius: RADIUSES.round,
  },
  controlIdle: centered(CHIP_SIZES.control),
  favorite: {
    ...centered(CHIP_SIZES.favorite),
    backgroundColor: withAlpha(PLAYER_CHIP.white, CHIP_ALPHAS.favorite),
    borderRadius: RADIUSES.round,
  },
  favoriteIdle: centered(CHIP_SIZES.favorite),
})

const PAINTED = { control: styles.control, favorite: styles.favorite } as const
const IDLE = { control: styles.controlIdle, favorite: styles.favoriteIdle } as const

/**
 * Visible translucent circle behind a player glyph. Sizing and alpha live here
 * (favorites 31 @ 0.25, active controls 35 @ 0.5) so every player button keeps
 * the same chip recipe.
 * @param root0 - Chip props.
 * @param root0.children - The glyph rendered inside the circle.
 * @param root0.variant - Chip tone: faint favorites or active control.
 * @param root0.visible - Paints the circle; the idle wrapper stays transparent.
 */
export const PlayerControlChip = ({
  children,
  variant = 'control',
  visible = true,
}: PropsWithChildren<{ variant?: ChipVariant; visible?: boolean }>) => (
  <View style={visible ? PAINTED[variant] : IDLE[variant]}>{children}</View>
)

import { PLAYER_SIZES } from '../theme/themed'

// Visible circle padding around the glyph; the control chip is the bolder,
// slightly larger variant used by the player controls.
const CONTROL_PADDING = 5

/** Control-variant chip diameter in dp; the favorite variant stays smaller. */
export const PLAYER_CONTROL_CHIP_SIZE =
  PLAYER_SIZES.fullscreenSecondaryIconSize + CONTROL_PADDING * 2

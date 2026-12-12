import { ctx } from '../../lib/reatom-ctx/ctx'
import { initializeCOLORS } from './colors'

// Initialize theme colors on module load
initializeCOLORS(ctx)

export const FONT_SIZES = {
  base: 14,
  h1: 30,
  h2: 24,
  h3: 20,
  h4: 15,
  h5: 10,
  lg: 18,
  md: 16,
  sm: 12,
  xl: 20,
  xs: 10,
  xxl: 24,
  xxxl: 30,
} as const

// Minimum accessible touch target for icon buttons (Apple HIG 44pt / Android
// Material 48dp). Enforced centrally by shared/ui/icon-button.
export const MIN_TOUCH_TARGET = 48

export const PLAYER_SIZES = {
  albumArtLarge: '45%',
  albumArtMini: 40,
  controlButtonSize: FONT_SIZES.xxl,
  // Fullscreen transport trio, rebalanced so the three glyphs read as one set:
  // play settled at 48 and the side glyphs grew to 30, so the trio is less
  // lopsided than the old 24/48 pair.
  fullscreenControlSize: 30,
  fullscreenPlayMargin: 40,
  fullscreenPlaySize: 48,
  // One uniform glyph size for every non-transport fullscreen control (repeat,
  // playlist toggle, ⋮, ♥/＋ and stop-all): a step above the old 24/18 set but
  // below the 30 transport tier (play 48), so the trio stays the biggest.
  fullscreenSecondaryIconSize: 25,
  // Wrapper margins of the trio; equal on both sides of play keeps it centred.
  fullscreenSideMargin: 28,
  miniPlayerHeight: 48,
  progressThumbSize: 12,
  // Approximation used only until the real height is measured (see shared/ui/layout)
  tabBarHeight: 80,
  // The wide layout keeps the mini pill as the only bottom chrome, so it grows
  // to balance the slimmer 48dp top island (user feedback 2026-11-27). A touch
  // taller calibration (64) gives the transport row more air.
  wideMiniPlayerHeight: 64,
} as const

export const RADIUSES = {
  high: 16,
  low: 8,
  middle: 12,
  round: 999,
  // Slider card corners.
  slider: 9,
} as const

export const INDENTS = {
  high: 24,
  highest: 32,
  low: 8,
  lowest: 4,
  medium: 16,
  middle: 12,
} as const

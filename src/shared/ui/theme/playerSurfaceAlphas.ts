// The fullscreen player always sits on the dark artwork backdrop, so its
// translucency scale is a fixed white-on-dark set rather than theme-derived.
export const PLAYER_PROGRESS_ALPHA = {
  buffered: 0.4,
  played: 0.7,
  track: 0.2,
} as const

// Translucent chips of the fullscreen controls. The base is pure white (the
// gray glass channels read dirty on the dark player); the alpha orders the
// tiers: the playlist toggle's active circle above the favorites circles.
export const PLAYER_CHIP = {
  activeAlpha: 0.5,
  favoriteAlpha: 0.25,
  white: '#ffffff',
} as const

export const PLAYER_ICON_ALPHA = 0.88

export const PLAYER_SUBTITLE_ALPHA = 0.7

// The fullscreen player always sits on the dark artwork backdrop, so its
// translucency scale is a fixed white-on-dark set rather than theme-derived.
export const PLAYER_PROGRESS_ALPHA = {
  buffered: 0.4,
  played: 0.8,
  track: 0.2,
} as const

export const PLAYER_ICON_ALPHA = 0.88

export const PLAYER_SUBTITLE_ALPHA = 0.7

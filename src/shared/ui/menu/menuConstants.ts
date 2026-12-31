// iOS-style menu corner radius from the redesign reference. RADIUSES has no
// ~22 step (16 jumps straight to round), so the menu kernel owns its value.
export const MENU_CORNER_RADIUS = 22

// Entrance starts scaled down around the anchor; exit collapses back to it.
export const MENU_ENTRANCE_START_SCALE = 0.2
export const MENU_DIM_OPACITY = 0.25
export const MENU_OPEN_FADE_MS = 160
// Entrance scale growth: a fast ease-out that lands directly on the final
// position (no spring overshoot at the end).
export const MENU_OPEN_SCALE_MS = 220
export const MENU_DIM_FADE_MS = 150
export const MENU_CLOSE_MS = 220

// Touch glow under the finger while dragging: a soft white radial haze
// roughly a full fingertip wide, faded in on gesture start and out on release.
export const MENU_TOUCH_GLOW_SIZE = 120
export const MENU_TOUCH_GLOW_FADE_IN_MS = 100
export const MENU_TOUCH_GLOW_FADE_OUT_MS = 150

// Two-layer rubber-band caps: past the edge the menu container follows the
// finger by at most 10px, while the content layer slides inside it by 30px.
export const MENU_RUBBER_BAND_CONTAINER_PX = 10
export const MENU_RUBBER_BAND_CONTENT_PX = 30

// Settle spring after a rubber-band drag: damping 24 is fast with at most a
// barely visible overshoot for stiffness 380 (queue-pager baseline: 20 / 220).
export const MENU_SETTLE_SPRING = { damping: 24, stiffness: 380 }

// iOS-style primary action grid shows at most three tiles in a row.
export const MENU_MAX_PRIMARY_ACTIONS = 3

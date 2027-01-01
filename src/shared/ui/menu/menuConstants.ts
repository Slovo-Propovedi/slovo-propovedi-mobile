// iOS-style menu corner radius from the redesign reference. RADIUSES has no
// ~22 step (16 jumps straight to round), so the menu kernel owns its value.
export const MENU_CORNER_RADIUS = 22

// Entrance starts scaled down around the anchor; exit collapses back to it.
// Fallback when anchor/menu width is unknown (ratio = anchorWidth/menuWidth).
export const MENU_ENTRANCE_START_SCALE = 0.2
export const MENU_ENTRANCE_START_SCALE_MIN = 0.15
export const MENU_ENTRANCE_START_SCALE_MAX = 0.9
export const MENU_DIM_OPACITY = 0.25
// Opacity fades fast so the menu is visible while the scale is still growing.
export const MENU_OPEN_FADE_MS = 100
// Entrance scale growth: a fast ease-out that lands directly on the final
// position (no spring overshoot at the end).
export const MENU_OPEN_SCALE_MS = 220
export const MENU_DIM_FADE_MS = 150
export const MENU_CLOSE_MS = 220

// Droplet entrance corner morph (driven by `scale`): alternating corners bulge
// while the menu grows from MENU_ENTRANCE_START_SCALE to 1, giving a gooey
// iOS-like blob that settles to a perfect rounded rect at rest.
export const MENU_ENTRANCE_CORNER_BIG_PX = 20
export const MENU_ENTRANCE_CORNER_SMALL_PX = 6
export const MENU_ENTRANCE_WOBBLE_SCALE = 0.04

// Touch glow under the finger while dragging: a soft white radial haze
// roughly a full fingertip wide, faded in on gesture start and out on release.
export const MENU_TOUCH_GLOW_SIZE = 120
export const MENU_TOUCH_GLOW_FADE_IN_MS = 100
export const MENU_TOUCH_GLOW_FADE_OUT_MS = 150

// Two-layer rubber-band caps (pinned menu, no 1:1 free travel): the container
// follows the finger by at most 10px, while the content layer slides inside it
// by 30px.
export const MENU_RUBBER_BAND_CONTAINER_PX = 10
export const MENU_RUBBER_BAND_CONTENT_PX = 30

// Settle springs after a rubber-band drag (stiffness kept fast; two ratios):
// offsets return immediately with a tiny follow-through, no visible wobble.
// user request: halve oscillation count — one small overshoot (ratio ≈ 0.92).
export const MENU_SETTLE_OFFSETS_SPRING = { damping: 36, stiffness: 380 }
// deform crosses rest once (size-compensation arc) then settles, no second swing.
// user request: halve oscillation count — one small overshoot (ratio ≈ 0.72).
export const MENU_SETTLE_DEFORM_SPRING = { damping: 28, stiffness: 380 }

// iOS-style primary action grid shows at most three tiles in a row.
export const MENU_MAX_PRIMARY_ACTIONS = 3

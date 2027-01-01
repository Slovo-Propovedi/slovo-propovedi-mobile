import { Easing } from 'react-native-reanimated'

// iOS-style menu corner radius from the redesign reference. RADIUSES has no
// ~28 step (16 jumps straight to round), so the menu kernel owns its value.
export const MENU_CORNER_RADIUS = 28

// Apple Music-style absolute width ceiling: on large screens menus stop
// growing past this width so long labels wrap inside the surface.
export const MENU_MAX_WIDTH = 320

// User ref: menu ≤ 70% of the screen width (1440×900 → 320, 390×844 → 273).
const MENU_MAX_WIDTH_RATIO = 0.7

// Dynamic width cap for a viewport: 70% of the width, ceiling 320.
export const getMenuMaxWidth = (viewport: { height: number; width: number }): number =>
  Math.min(MENU_MAX_WIDTH, MENU_MAX_WIDTH_RATIO * viewport.width)

// Inset between the menu surface and the divider span (vertical content
// wrapper padding, grid horizontal padding, both divider margins). User ref:
// 16 reads too small, 24 too large — the menu box crowds the screen edge.
export const MENU_CONTENT_INSET = 20

// Extra inset inside the divider span for item content (user ref, iOS Music):
// content is narrower than the dividers on all four sides — a divider extends
// past the icon edge on the left and past the text on the right.
export const MENU_ITEM_CONTENT_EXTRA_INSET = 12

// Entrance starts as a circle with the trigger's diameter and morphs into the
// measured menu box (size + corner radius); exit collapses back into it. The
// scale is only the fallback when the anchor rect is unknown.
export const MENU_ENTRANCE_START_SCALE = 0.2
// Entrance choreography: the bubble appears AT the button as a semi-transparent
// circle (instant 0.5, no fade from 0), snaps opaque within the first ~5% of the
// timeline, and the remaining ~95% is the visible opaque growth.
export const MENU_OPEN_INITIAL_OPACITY = 0.5
export const MENU_OPEN_OPAQUE_MS = 30
// Entrance scale growth: a fast ease-out that lands directly on the final
// position (no spring overshoot at the end).
export const MENU_OPEN_SCALE_MS = 220
export const MENU_CLOSE_MS = 220
// Close mirrors the open blink: opacity holds 1 through the shrink (the first
// 85%) and only the last stretch turns the bubble semi-transparent before it
// unmounts and the trigger reappears underneath.
export const MENU_CLOSE_OPACITY_HOLD_RATIO = 0.85
export const MENU_CLOSE_FINAL_OPACITY = 0.4
// Trigger fade retiming: on open the button stays visible until the bubble
// covers it, then dissolves underneath (delay 25ms, 60ms run); on close it
// reappears as the collapsing bubble reaches it (delay 150ms of 220ms, 70ms).
export const MENU_OPEN_TRIGGER_FADE_DELAY_MS = 25
export const MENU_OPEN_TRIGGER_FADE_MS = 60
export const MENU_CLOSE_TRIGGER_FADE_DELAY_MS = 150
export const MENU_CLOSE_TRIGGER_FADE_MS = 70

// Droplet entrance corner morph: alternating corners bulge from the circle to
// a perfect rounded rect at rest. Corners have their OWN slower driver
// (`cornerS`, 1 = circle → 0 = rest) that outlives the entrance scale, so the
// gooey wobble stays visible after the menu has grown to full size.
export const MENU_ENTRANCE_CORNER_MS = 340
export const MENU_ENTRANCE_CORNER_EASING = Easing.inOut(Easing.quad)
export const MENU_ENTRANCE_CORNER_BIG_PX = 26
export const MENU_ENTRANCE_CORNER_SMALL_PX = 10
export const MENU_ENTRANCE_WOBBLE_SCALE = 0.04
// Fallback circle-start radius cap (unknown anchor): tall menus stop at a
// rounded square, not a pill. With a measured trigger the radius is exactly
// half the trigger diameter, so the start reads as a perfect circle.
export const MENU_ENTRANCE_CIRCLE_CAP = 60

// Focus ring inset inside menu rows: the surface clips with overflow: hidden
// and a 28px corner, so a flush ring would lose its corners; an 8px inset
// (with the row's 8px ring radius) stays fully inside the clipped corner curve.
export const MENU_FOCUS_RING_INSET = 8

// Touch glow under the finger while dragging: a soft white haze spanning the
// full menu width and well beyond (menu width × ratio) so its rim never reads
// as a circle edge, faded in on gesture start and out on release. The gradient
// uses `closest-side` (ramp = 0.5 × diameter) instead of the default
// farthest-corner (0.707 × diameter), so the ratio compensates for the shorter
// ramp: 1.6 × (0.707 / 0.5) ≈ 2.26 → 2.2 keeps at least the previous reach.
export const MENU_TOUCH_GLOW_SIZE_RATIO = 2.2
export const MENU_TOUCH_GLOW_FADE_IN_MS = 100
export const MENU_TOUCH_GLOW_FADE_OUT_MS = 150

/**
 * Glow diameter for a measured menu width. Before the first layout the width
 * is unknown, so it falls back to the max menu width × ratio.
 * @param menuWidth - Measured menu width in px (0 before layout).
 * @returns Glow diameter in px.
 */
export const getMenuTouchGlowSize = (menuWidth: number): number =>
  (menuWidth > 0 ? menuWidth : MENU_MAX_WIDTH) * MENU_TOUCH_GLOW_SIZE_RATIO

// Two-layer rubber-band caps (pinned menu, no 1:1 free travel): the container
// follows the finger by at most 10px, while the content layer slides inside it
// by 30px.
export const MENU_RUBBER_BAND_CONTAINER_PX = 10
export const MENU_RUBBER_BAND_CONTENT_PX = 30

// Deterministic release settle after a rubber-band drag (no spring): every
// value animates through rest to one opposite overshoot, then back to rest.
// Overshoot magnitude as a ratio of the displaced offset.
export const MENU_SETTLE_OVERSHOOT_RATIO = 0.35
// Container offset overshoot cap in px.
export const MENU_SETTLE_OVERSHOOT_CONTAINER_MAX_PX = 8
// Content offset overshoot cap in px.
export const MENU_SETTLE_OVERSHOOT_CONTENT_MAX_PX = 20
// Deform overshoot as a fraction of the displaced delta past rest.
export const MENU_SETTLE_OVERSHOOT_DEFORM_RATIO = 0.4
// Phase 1 duration: fast ease-out to the overshoot point.
export const MENU_SETTLE_OVERSHOOT_MS = 140
// Phase 1 easing.
export const MENU_SETTLE_OVERSHOOT_EASING = Easing.out(Easing.cubic)
// Phase 2 duration: smooth return to rest.
export const MENU_SETTLE_RETURN_MS = 160
// Phase 2 easing.
export const MENU_SETTLE_RETURN_EASING = Easing.inOut(Easing.quad)

// Mouse wheel over a draggable menu drives the same jelly path as a drag; this
// idle gap without wheel events starts the deterministic settle.
export const MENU_WHEEL_IDLE_MS = 150
// Impulse pulse (blocked arrow key, TV D-pad): one damped nudge from rest —
// raw 60px lands on the capped 10px container / 18px content — with the jelly
// deformation at 60% of its ramp.
export const MENU_PULSE_DRAG_PX = 60
export const MENU_PULSE_JELLY_RAMP_RATIO = 0.6
// TV D-pad fallback pulses at most once per this window while keys repeat.
export const MENU_TV_PULSE_THROTTLE_MS = 250

// iOS-style primary grid: at most three tiles, 10px gap (cells stay flex: 1).
export const MENU_MAX_PRIMARY_ACTIONS = 3
export const MENU_GRID_GAP = 10

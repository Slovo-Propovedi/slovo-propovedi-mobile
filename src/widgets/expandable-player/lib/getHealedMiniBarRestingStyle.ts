import { PixelRatio } from 'react-native'
import { getMiniBarStyle } from './getMiniBarStyle'

/**
 * The healed resting width must move by at least one PHYSICAL pixel.
 *
 * Yoga rounds layouts to the device pixel grid, so a sub-pixel offset (the old
 * 0.01dp ≈ 0.03px at 2.75x) rounds to the SAME pixel and never re-lays the
 * pill's descendants out. 1.5px keeps float rounding off the pixel boundary
 * while staying visually imperceptible at every density.
 */
const MINI_BAR_RESTING_HEAL_PX = 1.5

/** The same heal expressed in dp for the current device density. */
export const MINI_BAR_RESTING_HEAL_DP = MINI_BAR_RESTING_HEAL_PX / getDensity()

/**
 * Device density with a guard for environments that report no scale: falling
 * back to 1 keeps the restatement at a full physical pixel instead of NaN,
 * which would silently drop the healed width.
 * @returns Pixels per dp, at least 1.
 */
function getDensity() {
  const density = PixelRatio.get()
  return density > 0 ? density : 1
}

/**
 * Restates the settled pill width with a pose-signed one-pixel heal offset.
 *
 * Reanimated applies the bar morph's final width to the pill's shadow node on
 * the UI thread, so a settle commit that repeats the same width is a no-op for
 * Yoga: the pill's descendants (the marquee text box) never re-lay-out and the
 * marquee keeps the PREVIOUS pose's measurement — collapsed measures the
 * expanded box (fits, no scroll) and expanded measures the collapsed one
 * (scrolls). Offsetting the committed width by at least one physical pixel
 * defeats that no-diff skip (the same trick as the Issue #63
 * `geometryReapplyTick` heal), so Yoga re-lays the pill out and the marquee's
 * `onLayout` reports the landed pose.
 *
 * The sign flips with the pose so consecutive settle commits always differ,
 * while the drift stays permanently bounded and invisible.
 * @param input - Settled mini-pill geometry inputs (see `getMiniBarStyle`).
 * @param barCollapsed - Whether the settled bar pose is the collapsed one.
 */
export const getHealedMiniBarRestingStyle = (
  input: Parameters<typeof getMiniBarStyle>[0],
  barCollapsed: boolean,
) => {
  const style = getMiniBarStyle(input)

  return {
    ...style,
    width: style.width + (barCollapsed ? MINI_BAR_RESTING_HEAL_DP : -MINI_BAR_RESTING_HEAL_DP),
  }
}

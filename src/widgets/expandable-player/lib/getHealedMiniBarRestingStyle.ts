import { getMiniBarStyle } from './getMiniBarStyle'

/**
 * Sub-pixel restatement of the settled mini-pill width.
 *
 * Reanimated applies the bar morph's final width to the pill's shadow node on
 * the UI thread, so a settle commit that repeats the same width is a no-op for
 * Yoga: the pill's descendants (the marquee text box) never re-lay-out and the
 * marquee keeps the PREVIOUS pose's measurement — collapsed measures the
 * expanded box (fits, no scroll) and expanded measures the collapsed one
 * (scrolls). Offsetting the committed width by ±0.01dp defeats that no-diff
 * skip (the same trick as the Issue #63 `geometryReapplyTick` heal), so Yoga
 * re-lays the pill out and the marquee's `onLayout` reports the landed pose.
 */
export const MINI_BAR_RESTING_HEAL_DP = 0.01

/**
 * Restates the settled pill width with a pose-signed sub-pixel heal offset.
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

/**
 * Alpha of the pinned band's backdrop copy.
 *
 * The copy is a full-window replica of the player backdrop, clipped to the
 * sticky header cell. It must be invisible while the header still sits in the
 * list flow: the real backdrop is right behind it then, so the copy would only
 * add a seam. It must be fully opaque exactly when the header pins — the first
 * moment a queue row can reach the band's bottom edge and would show through
 * the transparent header.
 *
 * The ramp ends AT the pin offset on purpose: during those last dp the cell is
 * still in flow, where the copy is shifted by at most the ramp length over a
 * blurred backdrop (invisible), and no row can be under the band yet (the first
 * row only reaches the band's bottom edge at the pin).
 *
 * Worklet-safe: called directly by the band copy's animated style.
 * @param scrollY - Live vertical list offset.
 * @param pinOffset - Content Y at which the sticky header pins (cover block height).
 * @param ramp - Ramp length ending at the pin offset; 0 steps at the pin.
 * @returns Copy opacity in [0, 1].
 */
export const getBandBackdropOpacity = (
  scrollY: number,
  pinOffset: number,
  ramp: number,
): number => {
  'worklet'
  if (ramp <= 0) return scrollY >= pinOffset ? 1 : 0

  return Math.min(Math.max((scrollY - (pinOffset - ramp)) / ramp, 0), 1)
}

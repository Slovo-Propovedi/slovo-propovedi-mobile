/**
 * Vertical shift of the pinned band's backdrop copy.
 *
 * The copy is a full-window replica of the player backdrop, placed in the
 * sticky header cell by the static local offset `-viewport.top`. That static
 * frame lands on the real window backdrop only once the cell pins (scrollY >=
 * pinOffset): in flow the cell sits `pinOffset - scrollY` px lower, so the copy
 * would paint a misaligned window slice (a solid surface slab on the theme
 * fallback). Shifting the copy up by exactly that distance keeps its frame on
 * the window at every scroll position, including the overscroll bounce.
 *
 * This is the one intentional positional worklet on scroll: rows stay
 * React-committed because a second offset on visible row content double-applies
 * and flickers, while this transform exists to keep alignment and its
 * worst-case artifact is a sub-frame shift of a blurred image — never a solid
 * slab, because the copy is always opaque and always aligned.
 *
 * The same alignment holds during the queue morph: the cell's enter pose
 * translates the whole band (including this copy), so `enterOffset` — the
 * enter pose's translateY — is subtracted as well. Otherwise the backdrop
 * slice trails the real window backdrop by the enter offset while the band
 * slides in/out.
 *
 * Worklet-safe: called directly by the band copy's animated style.
 * @param scrollY - Live vertical list offset.
 * @param pinOffset - Content Y at which the sticky header pins (cover block height).
 * @param enterOffset - Band enter pose translateY in dp (0 at rest / reduced motion).
 * @returns Copy translateY: the negative in-flow distance to the pin minus the enter offset.
 */
export const getBandCopyShift = (scrollY: number, pinOffset: number, enterOffset = 0): number => {
  'worklet'

  return Math.min(scrollY - pinOffset, 0) - enterOffset
}

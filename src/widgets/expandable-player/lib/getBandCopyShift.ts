import { type QueueFlightOffset } from './queueFlightOffset'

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
 * The queue context adds its own cell translations on top of the scroll
 * offset: the band enter pose translates the whole cell (and this copy), and
 * the queue pager column slides the queue page (and this copy) down on a
 * History pull. Both terms come from the SAME `QueueFlightOffset` the content
 * layers consume, so the substrate slice stays window-aligned and cannot lag
 * the content when a new queue flight term is added.
 *
 * Worklet-safe: called directly by the band copy's animated style.
 * @param offset - Composite queue flight offset (scroll, pager, enter terms).
 * @param pinOffset - Content Y at which the sticky header pins (cover block height).
 * @param pagerPage - Which pager page's column travel the band rides.
 * @returns Copy translateY: negative in-flow distance minus enter and pager travel.
 */
export const getBandCopyShift = (
  offset: QueueFlightOffset,
  pinOffset: number,
  pagerPage: 'history' | 'queue' = 'queue',
): number => {
  'worklet'
  const inFlowShift = Math.min(offset.scrollY - pinOffset, 0)
  const pagerTravel = pagerPage === 'history' ? offset.historyPagerY : offset.pagerY

  return inFlowShift - offset.enterY - pagerTravel
}

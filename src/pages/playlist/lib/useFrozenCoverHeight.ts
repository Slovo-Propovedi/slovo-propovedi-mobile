import { useState } from 'react'

// Cover height tracks the visible content area but never outgrows the ceiling:
// on large screens the cap keeps the hero proportional, on small ones the cover
// shrinks with the viewport.
const MAX_IMAGE_HEIGHT = 600
// Cover height is 65% of the visible content area.
const BASE_IMAGE_HEIGHT_RATIO = 0.65

/**
 * Height of the playlist hero cover, frozen per window size.
 *
 * The frame a screen paints first is the design authority: the system-bar
 * insets can settle ~0.5 s later, and a late delivery must never shift the hero
 * of the mounted screen. A rotation changes the window size and therefore
 * recomputes; returning to a visited size reuses that size's opening value.
 * @param windowWidth - Current window width in dp.
 * @param windowHeight - Current window height in dp.
 * @param safeTop - Top safe-area inset in dp.
 * @param safeBottom - Bottom safe-area inset in dp.
 * @returns Frozen cover height in dp.
 */
export const useFrozenCoverHeight = (
  windowWidth: number,
  windowHeight: number,
  safeTop: number,
  safeBottom: number,
): number => {
  const [frozenHeights] = useState(() => new Map<string, number>())
  const dimensionKey = `${windowWidth}x${windowHeight}`
  const frozenHeight = frozenHeights.get(dimensionKey)
  if (frozenHeight !== undefined) return frozenHeight

  const visibleHeight = Math.max(windowHeight - safeTop - safeBottom, 0)
  const height = Math.min(visibleHeight * BASE_IMAGE_HEIGHT_RATIO, MAX_IMAGE_HEIGHT)
  frozenHeights.set(dimensionKey, height)

  return height
}

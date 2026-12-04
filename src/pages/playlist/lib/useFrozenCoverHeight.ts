import { useState } from 'react'
import { resolveViewportSize, useNativeWindowFrame } from 'shared/ui/layout'

// Cover height tracks the visible content area but never outgrows the ceiling:
// on large screens the cap keeps the hero proportional, on small ones the cover
// shrinks with the viewport.
const MAX_IMAGE_HEIGHT = 600
// Cover height is 65% of the visible content area.
const BASE_IMAGE_HEIGHT_RATIO = 0.65

/**
 * Height of the playlist hero cover, frozen per viewport size.
 *
 * The frame a screen paints first is the design authority: the system-bar
 * insets can settle ~0.5 s later, and a late delivery must never shift the hero
 * of the mounted screen. A rotation changes the viewport size and therefore
 * recomputes; returning to a visited size reuses that size's opening value.
 *
 * The viewport comes from the trusted native frame during a rotation, not from
 * the lagging `useWindowDimensions` value, so the cover is already sized for the
 * new orientation while the native relayout settles.
 * @param windowWidth - Live RN window width in dp.
 * @param windowHeight - Live RN window height in dp.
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
  const nativeFrame = useNativeWindowFrame()
  const { height: viewportHeight, width: viewportWidth } = resolveViewportSize(
    nativeFrame,
    windowWidth,
    windowHeight,
  )
  const [frozenHeights] = useState(() => new Map<string, number>())
  const dimensionKey = `${viewportWidth}x${viewportHeight}`
  const frozenHeight = frozenHeights.get(dimensionKey)
  if (frozenHeight !== undefined) return frozenHeight

  const visibleHeight = Math.max(viewportHeight - safeTop - safeBottom, 0)
  const height = Math.min(visibleHeight * BASE_IMAGE_HEIGHT_RATIO, MAX_IMAGE_HEIGHT)
  frozenHeights.set(dimensionKey, height)

  return height
}

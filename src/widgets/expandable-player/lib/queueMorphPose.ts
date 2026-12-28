import { FONT_SIZES } from 'shared/ui/theme'
import { MORPH_ARTWORK_END } from './getMorphPoses'
import { type QueueRect, type QueueSquare } from './queueMorphGeometry'
import { FULLSCREEN_TRACK_FONT_SIZE } from './trackTextMetrics'

const clamp01 = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

const interpolate = (from: number, to: number, progress: number): number => {
  'worklet'
  return from + (to - from) * progress
}

/**
 * Normalized flight progress over the artwork's window `[0, MORPH_ARTWORK_END]`,
 * so titles, buttons and the cover share one arrival beat. Worklet-safe.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 */
export const getQueueMorphWindowProgress = (queueProgress: number): number => {
  'worklet'
  return clamp01(queueProgress / MORPH_ARTWORK_END)
}

/**
 * Square cover flight from its fullscreen slot to the compact queue slot over
 * the artwork window; the list scroll offset follows the queue progress so a
 * scrolled open/close starts from the scrolled slot. Worklet-safe.
 * @param full - Fullscreen cover square.
 * @param compact - Compact queue cover square.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 * @param scrollY - Live queue list offset.
 */
export const getQueueSquareFlight = (
  full: QueueSquare,
  compact: QueueSquare,
  queueProgress: number,
  scrollY: number,
): QueueSquare => {
  'worklet'
  const t = getQueueMorphWindowProgress(queueProgress)
  const scrollOffset = scrollY * clamp01(queueProgress)
  if (t <= 0) return { left: full.left, size: full.size, top: full.top - scrollOffset }
  if (t >= 1) return { left: compact.left, size: compact.size, top: compact.top - scrollOffset }

  return {
    left: interpolate(full.left, compact.left, t),
    size: interpolate(full.size, compact.size, t),
    top: interpolate(full.top, compact.top, t) - scrollOffset,
  }
}

/**
 * Title/subtitle flight over the artwork window: the rendered block rectangle
 * interpolates to the compact slot while the glyph scale shrinks uniformly to
 * the compact font size. Worklet-safe.
 * @param full - Fullscreen title block rect.
 * @param compact - Compact queue title slot rect.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 * @param scrollY - Live queue list offset.
 */
export const getQueueTitleSlot = (
  full: QueueRect,
  compact: QueueRect,
  queueProgress: number,
  scrollY: number,
): { glyphScale: number; rect: QueueRect } => {
  'worklet'
  const t = getQueueMorphWindowProgress(queueProgress)
  const scrollOffset = scrollY * clamp01(queueProgress)
  const compactGlyph = FONT_SIZES.lg / FULLSCREEN_TRACK_FONT_SIZE
  if (t <= 0) return { glyphScale: 1, rect: { ...full, top: full.top - scrollOffset } }
  if (t >= 1)
    return { glyphScale: compactGlyph, rect: { ...compact, top: compact.top - scrollOffset } }

  return {
    glyphScale: interpolate(1, compactGlyph, t),
    rect: {
      height: interpolate(full.height, compact.height, t),
      left: interpolate(full.left, compact.left, t),
      top: interpolate(full.top, compact.top, t) - scrollOffset,
      width: interpolate(full.width, compact.width, t),
    },
  }
}

/**
 * Favorites cluster flight over the artwork window; the list scroll offset
 * follows the queue progress. Worklet-safe.
 * @param full - Fullscreen favorites slot rect.
 * @param compact - Compact queue favorites slot rect.
 * @param queueProgress - Queue morph progress (0 = cover, 1 = list).
 * @param scrollY - Live queue list offset.
 */
export const getQueueFavoritesSlot = (
  full: QueueRect,
  compact: QueueRect,
  queueProgress: number,
  scrollY: number,
): QueueRect => {
  'worklet'
  const t = getQueueMorphWindowProgress(queueProgress)
  const scrollOffset = scrollY * clamp01(queueProgress)
  if (t <= 0) return { ...full, top: full.top - scrollOffset }
  if (t >= 1) return { ...compact, top: compact.top - scrollOffset }

  return {
    height: interpolate(full.height, compact.height, t),
    left: interpolate(full.left, compact.left, t),
    top: interpolate(full.top, compact.top, t) - scrollOffset,
    width: interpolate(full.width, compact.width, t),
  }
}

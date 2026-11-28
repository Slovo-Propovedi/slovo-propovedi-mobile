import { initialWindowMetrics } from 'react-native-safe-area-context'
import {
  type EdgeInsets,
  type InsetsCache,
  readInsetsCache,
  writeInsetsCache,
} from './insetsCachePersistence'

const getOrientation = (width: number, height: number): keyof InsetsCache =>
  width > height ? 'landscape' : 'portrait'

// The bottom edge is not a sysbar signal: a full-screen device may report only
// it, so a delivery needs a visible top or side edge to describe the chrome.
const hasVisibleEdge = (insets: EdgeInsets): boolean =>
  insets.top > 0 || insets.left > 0 || insets.right > 0

const INSET_EDGES = ['bottom', 'left', 'right', 'top'] as const

/**
 * Two deliveries carry the same values when all four edges match.
 * @param first - Previously accepted delivery.
 * @param second - Delivery to compare against it.
 */
export const areSameInsets = (first: EdgeInsets, second: EdgeInsets): boolean =>
  INSET_EDGES.every(edge => first[edge] === second[edge])

// The measured rotation storm lasts up to 468 ms: the relayout flips the frame
// first and the deliveries still repeat the previous orientation's insets meanwhile.
export const INSETS_SETTLE_MS = 500

// The native window snapshot seeds the boot orientation synchronously, so the
// first commit after a reload or a cold start already carries real insets; the
// other orientation starts unknown and is hydrated from storage in the background.
const seedFromWindowMetrics = (): InsetsCache => {
  const seed: InsetsCache = { landscape: null, portrait: null }
  const metrics = initialWindowMetrics
  if (!metrics || !hasVisibleEdge(metrics.insets)) return seed

  seed[getOrientation(metrics.frame.width, metrics.frame.height)] = { ...metrics.insets }

  return seed
}

let cache = seedFromWindowMetrics()
// Orientation of the last delivery and the moment it flipped: a replacement for
// the other orientation's slot is held until the storm settles.
let lastRecordedOrientation: keyof InsetsCache | null = null
let lastOrientationFlipAt: null | number = null
const listeners = new Set<() => void>()

const notifyInsetsCache = (): void => listeners.forEach(listener => listener())

export const subscribeToInsetsCache = (listener: () => void): (() => void) => {
  listeners.add(listener)

  return () => void listeners.delete(listener)
}

/**
 * Settled insets of the window's orientation, or `null` when it was never seen.
 * @param width - Window width in dp.
 * @param height - Window height in dp.
 * @returns Stored insets for that orientation, or `null` before its first visit.
 */
export const getInsetsForOrientation = (width: number, height: number): EdgeInsets | null =>
  cache[getOrientation(width, height)]

const isRotationStorm = (): boolean =>
  lastOrientationFlipAt !== null && Date.now() - lastOrientationFlipAt < INSETS_SETTLE_MS

/**
 * Stores a live delivery under its own frame's orientation (a stale delivery
 * lands in its old slot). All-zero insets and a frameless delivery are ignored.
 *
 * An EMPTY slot records immediately: the first visit has no better value. A
 * non-empty slot is HELD while the rotation storm is still settling — the first
 * deliveries after a flip repeat the previous orientation's insets, so a
 * replacement inside that window is not trusted.
 * @param insets - Live delivery (top/bottom/left/right in dp).
 * @param width - Frame width in dp of the delivery's own event.
 * @param height - Frame height in dp of the delivery's own event.
 */
export const recordInsets = (insets: EdgeInsets, width: number, height: number): void => {
  if (width <= 0 || height <= 0) return

  const orientation = getOrientation(width, height)
  if (lastRecordedOrientation !== null && lastRecordedOrientation !== orientation)
    lastOrientationFlipAt = Date.now()

  lastRecordedOrientation = orientation

  if (!hasVisibleEdge(insets)) return

  const current = cache[orientation]
  if (current !== null && areSameInsets(current, insets)) return
  if (current !== null && isRotationStorm()) return

  cache = { ...cache, [orientation]: insets }
  notifyInsetsCache()
  void writeInsetsCache(cache)
}

const mergeHydratedInsets = (stored: InsetsCache): void => {
  const portrait = cache.portrait ?? stored.portrait
  const landscape = cache.landscape ?? stored.landscape
  if (portrait === cache.portrait && landscape === cache.landscape) return

  cache = { landscape, portrait }
  notifyInsetsCache()
}

/**
 * Fills the orientations this session has not seen yet from storage; a live
 * delivery recorded before the read wins over the stored copy.
 */
export const hydrateInsetsCache = async (): Promise<void> => {
  const stored = await readInsetsCache()
  if (!stored) return

  mergeHydratedInsets(stored)
}

/** Test isolation only: restores the module-init seed and clears the storm state. */
export const resetInsetsCacheForTests = (): void => {
  cache = seedFromWindowMetrics()
  lastRecordedOrientation = null
  lastOrientationFlipAt = null
}

void hydrateInsetsCache()

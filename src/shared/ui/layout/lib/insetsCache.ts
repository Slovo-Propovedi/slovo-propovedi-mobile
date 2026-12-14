import { areSameInsets } from './insetsCacheDedupe'
import { recordWindowFrame, resetWindowFrameForTests } from './insetsCacheFrame'
import { notifyInsetsCache } from './insetsCacheListeners'
import {
  type EdgeInsets,
  type InsetsCache,
  readInsetsCache,
  writeInsetsCache,
} from './insetsCachePersistence'
import { getOrientation, hasVisibleEdge, seedFromWindowMetrics } from './insetsCacheSeed'
import {
  discardHeldDelivery,
  holdDelivery,
  isRotationStorm,
  noteDeliveryOrientation,
  resetInsetsStormForTests,
} from './insetsCacheStorm'

/**
 * Origin of a delivery. The native `WindowInsets` event is read synchronously
 * at the delivery's own new frame, so its values are trusted; safe-area
 * deliveries can be stale, all-zero or unpaired with the frame flip.
 */
export type InsetsSource = 'native-event' | 'safe-area'

const NATIVE_EVENT_SOURCE: InsetsSource = 'native-event'

// The native window snapshot seeds the boot orientation synchronously, so the
// first commit after a reload or a cold start already carries real insets; the
// other orientation starts unknown and is hydrated from storage in the background.
let cache = seedFromWindowMetrics()

/**
 * Settled insets of the window's orientation, or `null` when it was never seen.
 * @param width - Window width in dp.
 * @param height - Window height in dp.
 * @returns Stored insets for that orientation, or `null` before its first visit.
 */
export const getInsetsForOrientation = (width: number, height: number): EdgeInsets | null =>
  cache[getOrientation(width, height)]

const applyInsets = (insets: EdgeInsets, orientation: keyof InsetsCache): void => {
  cache = { ...cache, [orientation]: insets }
  notifyInsetsCache()
  void writeInsetsCache(cache)
}

/**
 * Stores a live delivery under its own frame's orientation (a stale delivery
 * lands in its old slot). All-zero insets and a frameless delivery are ignored.
 *
 * An EMPTY slot records immediately: the first visit has no better value. A
 * replacement for a non-empty slot is HELD while the rotation storm is still
 * settling — the first deliveries after a flip repeat the previous
 * orientation's insets, so a replacement inside that window is not trusted. The
 * held delivery applies when the window elapses, so a real change seen inside
 * the storm is never lost.
 *
 * A delivery from the `native-event` source is trusted: it is read synchronously
 * at its own (new) frame, so it bypasses the settle hold, replaces the slot at
 * once and discards any held untrusted delivery for that orientation.
 * @param insets - Live delivery (top/bottom/left/right in dp).
 * @param width - Frame width in dp of the delivery's own event.
 * @param height - Frame height in dp of the delivery's own event.
 * @param source - Origin of the delivery; only `native-event` is trusted.
 */
export const recordInsets = (
  insets: EdgeInsets,
  width: number,
  height: number,
  source: InsetsSource = 'safe-area',
): void => {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return

  // The trusted native event is the earliest truthful rotation frame. Record it
  // before any dedupe/edge filtering; the notification is deferred, so an insets
  // change below still emits a single update.
  const frameChanged = source === NATIVE_EVENT_SOURCE && recordWindowFrame(width, height)

  const orientation = getOrientation(width, height)
  noteDeliveryOrientation(orientation)

  if (!hasVisibleEdge(insets)) {
    if (frameChanged) notifyInsetsCache()

    return
  }

  if (source === NATIVE_EVENT_SOURCE) discardHeldDelivery(orientation)

  const current = cache[orientation]
  if (current !== null && areSameInsets(current, insets)) {
    if (frameChanged) notifyInsetsCache()

    return
  }
  if (current !== null && isRotationStorm() && source !== NATIVE_EVENT_SOURCE)
    return holdDelivery(insets, orientation, applyInsets)

  applyInsets(insets, orientation)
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
  resetWindowFrameForTests()
  resetInsetsStormForTests()
}

void hydrateInsetsCache()

import AsyncStorage from '@react-native-async-storage/async-storage'
import { initialWindowMetrics } from 'react-native-safe-area-context'
import z from 'zod'

/** AsyncStorage key of the per-orientation insets cache (see docs/contracts/storage.md). */
export const INSETS_CACHE_KEY = 'insets_cache_v1'

const edgeInsetsSchema = z.object({
  bottom: z.number(),
  left: z.number(),
  right: z.number(),
  top: z.number(),
})

export type EdgeInsets = z.infer<typeof edgeInsetsSchema>

const insetsCacheSchema = z.object({
  landscape: edgeInsetsSchema.nullable().default(null),
  portrait: edgeInsetsSchema.nullable().default(null),
})

type InsetsCache = z.infer<typeof insetsCacheSchema>

const getOrientation = (width: number, height: number): keyof InsetsCache =>
  width > height ? 'landscape' : 'portrait'

// The native window snapshot seeds the boot orientation synchronously, so the
// first commit after a reload or a cold start already carries real insets; the
// other orientation starts unknown and is hydrated from storage in the background.
const seedFromWindowMetrics = (): InsetsCache => {
  const cache: InsetsCache = { landscape: null, portrait: null }
  const metrics = initialWindowMetrics
  if (!metrics) return cache

  const orientation = getOrientation(metrics.frame.width, metrics.frame.height)
  cache[orientation] = { ...metrics.insets }
  return cache
}

let cache = seedFromWindowMetrics()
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

const hasVisibleEdge = (insets: EdgeInsets): boolean =>
  insets.top > 0 || insets.left > 0 || insets.right > 0

const INSET_EDGES = ['bottom', 'left', 'right', 'top'] as const

const areSameInsets = (first: EdgeInsets, second: EdgeInsets): boolean =>
  INSET_EDGES.every(edge => first[edge] === second[edge])

const persistInsetsCache = async (): Promise<void> => {
  try {
    await AsyncStorage.setItem(INSETS_CACHE_KEY, JSON.stringify(cache))
  } catch (error) {
    // The cache is an optimization: a lost write costs one shift, never a crash.
    console.warn('[insets-cache] persist failed:', error)
  }
}

/**
 * Stores a live delivery under its own frame's orientation (a stale delivery
 * lands in its old slot). All-zero insets and a frameless delivery are ignored.
 * @param insets - Live delivery (top/bottom/left/right in dp).
 * @param width - Frame width in dp of the delivery's own event.
 * @param height - Frame height in dp of the delivery's own event.
 */
export const recordInsets = (insets: EdgeInsets, width: number, height: number): void => {
  if (!hasVisibleEdge(insets) || width <= 0 || height <= 0) return

  const orientation = getOrientation(width, height)
  const current = cache[orientation]
  if (current !== null && areSameInsets(current, insets)) return

  cache = { ...cache, [orientation]: insets }
  notifyInsetsCache()
  void persistInsetsCache()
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
  try {
    const raw = await AsyncStorage.getItem(INSETS_CACHE_KEY)
    if (!raw) return

    const parsed = insetsCacheSchema.safeParse(JSON.parse(raw) as unknown)
    if (!parsed.success) return

    mergeHydratedInsets(parsed.data)
  } catch (error) {
    console.warn('[insets-cache] hydrate failed:', error)
  }
}

/** Test isolation only: restores the module-init seed. */
export const resetInsetsCacheForTests = (): void => {
  cache = seedFromWindowMetrics()
}

void hydrateInsetsCache()

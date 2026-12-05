import { initialWindowMetrics } from 'react-native-safe-area-context'
import { type EdgeInsets, type InsetsCache } from './insetsCachePersistence'

/**
 * Cache key of the orientation a frame size belongs to.
 * @param width - Frame width in dp.
 * @param height - Frame height in dp.
 */
export const getOrientation = (width: number, height: number): keyof InsetsCache =>
  width > height ? 'landscape' : 'portrait'

// The bottom edge is not a sysbar signal: a full-screen device may report only
// it, so a delivery needs a visible top or side edge to describe the chrome.
export const hasVisibleEdge = (insets: EdgeInsets): boolean =>
  insets.top > 0 || insets.left > 0 || insets.right > 0

// The native window snapshot seeds the boot orientation synchronously, so the
// first commit after a reload or a cold start already carries real insets; the
// other orientation starts unknown and is hydrated from storage in the background.
export const seedFromWindowMetrics = (): InsetsCache => {
  const seed: InsetsCache = { landscape: null, portrait: null }
  const metrics = initialWindowMetrics
  if (!metrics || !hasVisibleEdge(metrics.insets)) return seed

  seed[getOrientation(metrics.frame.width, metrics.frame.height)] = { ...metrics.insets }

  return seed
}

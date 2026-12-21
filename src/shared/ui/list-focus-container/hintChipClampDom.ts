import { ARROW_HINT_ATTRIBUTE } from '../../lib/arrow-group/arrowHint'
import { readDomRect } from '../../lib/dom/readDomRect'
import { FULLSCREEN_PLAYER_SELECTOR } from '../../lib/tab-cycle/webTabCycle.markers'

// Gap between the clamped chip and the clamp edge (tab bar bottom / player top).
const CLAMP_GAP = 10
const TABBAR_SELECTOR = `[${ARROW_HINT_ATTRIBUTE}="tabbar"]`

export interface ClampLineCache {
  line: ClampLine | null
  node: unknown
}

export type HintChipClampTarget = 'player' | 'tabbar'

interface ClampLine {
  /** True when the edge is the compact viewport-top fallback (bottom tab bar). */
  isViewportTop: boolean
  /** Clamp line in viewport pixels. */
  line: number
}

const queryDocument = (selector: string): unknown => {
  if (typeof document === 'undefined') return null
  const query = Reflect.get(document, 'querySelector')
  if (typeof query !== 'function') return null

  return query.call(document, selector)
}

const readViewportHeight = (): null | number => {
  if (typeof window === 'undefined') return null
  const height = Reflect.get(window, 'innerHeight')

  return typeof height === 'number' && Number.isFinite(height) && height > 0 ? height : null
}

const readWrapperNode = (layer: unknown): unknown => {
  if (typeof layer !== 'object' || layer === null) return null

  return Reflect.get(layer, 'parentElement') ?? Reflect.get(layer, 'offsetParent') ?? null
}

/**
 * Reads the wrapper box top the chip is positioned against.
 * @param layer - The absolutely positioned chip layer node.
 * @returns The wrapper top in viewport pixels, or null when unmeasurable.
 */
export const readWrapperTop = (layer: unknown): null | number => {
  const rect = readDomRect(readWrapperNode(layer))

  return rect === null ? null : rect.top
}

// A top tab bar defines the pinned line just below its bottom edge. A bottom
// tab bar (compact layout) does not occupy the top, so the chip pins near the
// viewport top instead of jumping behind the bottom bar.
const readClampLineFromNode = (target: HintChipClampTarget, node: unknown): ClampLine => {
  const rect = readDomRect(node)
  if (target === 'player')
    return {
      isViewportTop: false,
      line: rect === null ? CLAMP_GAP : Math.max(rect.top, 0) + CLAMP_GAP,
    }
  if (rect === null) return { isViewportTop: true, line: CLAMP_GAP }
  const viewportHeight = readViewportHeight()
  const isTopTabbar = viewportHeight === null || rect.top + rect.height <= viewportHeight / 2

  return isTopTabbar
    ? { isViewportTop: false, line: Math.max(rect.top, 0) + rect.height + CLAMP_GAP }
    : { isViewportTop: true, line: CLAMP_GAP }
}

const readClampNode = (target: HintChipClampTarget): unknown => {
  if (target === 'player') return queryDocument(FULLSCREEN_PLAYER_SELECTOR)

  return queryDocument(TABBAR_SELECTOR)
}

const isConnectedNode = (node: unknown): boolean => {
  if (typeof node !== 'object' || node === null) return false
  const connected = Reflect.get(node, 'isConnected')

  return connected !== false
}

/**
 * Reads the clamp line, reusing the cached value while the clamp node stays
 * connected: the edge only moves on layout changes, which invalidate the cache.
 * @param target - Clamp edge kind.
 * @param cache - Per-hook clamp line cache, cleared on resize.
 * @returns The clamp line and whether it is the compact viewport-top fallback.
 */
export const readClampLine = (target: HintChipClampTarget, cache: ClampLineCache): ClampLine => {
  if (cache.line !== null && isConnectedNode(cache.node)) return cache.line
  const node = readClampNode(target)
  const line = readClampLineFromNode(target, node)
  cache.node = node
  cache.line = line

  return line
}

const readEventTarget = (event: unknown): unknown => {
  if (typeof event !== 'object' || event === null) return null

  return Reflect.get(event, 'target') ?? null
}

/**
 * Whether a scroll event came from a scroller inside the wrapper: such a scroll
 * moves content under the chip, not the wrapper box, so the clamp is unchanged.
 * @param event - Scroll event candidate.
 * @param layer - The absolutely positioned chip layer node.
 * @returns True when the event target is contained by the wrapper node.
 */
export const isScrollInsideWrapper = (event: unknown, layer: unknown): boolean => {
  const target = readEventTarget(event)
  if (typeof target !== 'object' || target === null) return false
  const wrapper = readWrapperNode(layer)
  if (typeof wrapper !== 'object' || wrapper === null) return false
  const contains = Reflect.get(wrapper, 'contains')
  if (typeof contains !== 'function') return false

  return contains.call(wrapper, target) === true
}

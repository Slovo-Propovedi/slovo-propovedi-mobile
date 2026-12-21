import { PAGE_HEADER_SELECTOR } from '../../lib/dom/pageHeader'
import { readDomRect } from '../../lib/dom/readDomRect'

// Gap between the chip and the page header block bottom while the header is visible.
const HEADER_GAP = 8

export interface HeaderLineCache {
  nodes: null | unknown[]
}

const queryDocumentAll = (selector: string): unknown[] => {
  if (typeof document === 'undefined') return []
  const query = Reflect.get(document, 'querySelectorAll')
  if (typeof query !== 'function') return []
  const list = query.call(document, selector)
  const length = Reflect.get(list, 'length')
  if (typeof length !== 'number') return []
  const nodes: unknown[] = []
  for (let index = 0; index < length; index += 1) nodes.push(Reflect.get(list, index))

  return nodes
}

const readViewportHeight = (): null | number => {
  if (typeof window === 'undefined') return null
  const height = Reflect.get(window, 'innerHeight')

  return typeof height === 'number' && Number.isFinite(height) && height > 0 ? height : null
}

const isConnectedNode = (node: unknown): boolean => {
  if (typeof node !== 'object' || node === null) return false
  const connected = Reflect.get(node, 'isConnected')

  return connected !== false
}

// The header block scrolls with the page, so its nodes are cached between
// frames while its rect is read on every measure pass.
const readHeaderNodes = (cache: HeaderLineCache): unknown[] => {
  if (cache.nodes !== null && cache.nodes.every(isConnectedNode)) return cache.nodes
  const nodes = queryDocumentAll(PAGE_HEADER_SELECTOR)
  cache.nodes = nodes

  return nodes
}

const readHeaderBottom = (nodes: unknown[]): null | number => {
  if (nodes.length === 0) return null
  const viewportHeight = readViewportHeight()
  let bottom: null | number = null
  for (const node of nodes) {
    const rect = readDomRect(node)
    if (rect === null || rect.height <= 0) continue
    const rectBottom = rect.top + rect.height
    if (viewportHeight !== null && (rect.top >= viewportHeight || rectBottom <= 0)) continue
    if (bottom === null || rectBottom > bottom) bottom = rectBottom
  }

  return bottom
}

/**
 * Reads the page header clamp line: the header block bottom plus the chip gap
 * while any marked header row intersects the viewport, or null once the header
 * has scrolled out (or when the page has no marked header block).
 * @param cache - Per-hook header node cache, cleared on resize.
 * @returns The header clamp line in viewport pixels, or null.
 */
export const readHeaderLine = (cache: HeaderLineCache): null | number => {
  const bottom = readHeaderBottom(readHeaderNodes(cache))

  return bottom === null ? null : bottom + HEADER_GAP
}

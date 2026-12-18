import {
  firstRendered,
  isRecord,
  isRenderedElement,
  readAppRoot,
  readQuery,
} from '../tab-cycle/webTabCycle.dom'
import { focusDomNodeVerified } from '../tab-cycle/webTabCycle.focus'

const SLIDER_ROOT_SELECTOR = '[data-testid="slider-root"]'
const SLIDER_TITLE_SELECTOR = '[data-testid="slider-title-button"]'
// DOM marker of the last focused sliders-region element, read by the pill's
// Shift+Tab exit (mirrors the arrow-group entry-marker convention).
const REGION_ENTRY_ATTRIBUTE = 'data-slider-region-entry'

let rememberedEntry: null | unknown = null

const isRegionEntryNode = (node: unknown): node is Record<string, unknown> =>
  isRecord(node) && typeof node.focus === 'function' && typeof node.setAttribute === 'function'

const setEntryMarker = (node: unknown, marked: boolean): void => {
  if (!isRecord(node)) return
  const method = marked ? 'setAttribute' : 'removeAttribute'
  const call = Reflect.get(node, method)
  if (typeof call !== 'function') return
  Reflect.apply(call, node, marked ? [REGION_ENTRY_ATTRIBUTE, 'true'] : [REGION_ENTRY_ATTRIBUTE])
}

const isConnectedEntry = (node: unknown): boolean =>
  !(isRecord(node) && 'isConnected' in node && node.isConnected === false)

/**
 * Records the sliders-region element that just received focus (a header or a
 * card), marking it as the pill's backward entry target.
 * @param node - Focused DOM node; non-DOM nodes are ignored.
 */
export const rememberSliderRegionEntry = (node: unknown): void => {
  if (!isRegionEntryNode(node)) return
  if (rememberedEntry === node) return
  setEntryMarker(rememberedEntry, false)
  rememberedEntry = node
  setEntryMarker(node, true)
}

/**
 * Extracts and remembers the focused DOM node of a focus event.
 * @param event - Focus event candidate (native events carry a tag, not a node).
 */
export const rememberSliderRegionEntryFromEvent = (event: unknown): void => {
  if (!isRecord(event) || !('target' in event)) return
  rememberSliderRegionEntry(event.target)
}

/** Clears the sliders-region entry memory and its DOM marker. */
export const clearSliderRegionEntry = (): void => {
  setEntryMarker(rememberedEntry, false)
  rememberedEntry = null
}

/**
 * Rendered slider roots of the current page.
 * @param root - Page root to query.
 * @returns Rendered slider root nodes.
 */
export const sliderRootsIn = (root: unknown): unknown[] =>
  readQuery(root, SLIDER_ROOT_SELECTOR).filter(isRenderedElement)

/**
 * Web Shift+Tab entry from the mini pill into the sliders region: focuses the
 * remembered element and verifies real DOM focus moved there, falling back to
 * the first slider header when memory is stale or nothing was focused yet.
 * @param root - Page root used to resolve the first slider header.
 * @returns True when an element took real focus.
 */
export const focusSliderRegionEntry = (root: unknown = readAppRoot()): boolean => {
  const entry = rememberedEntry
  if (
    entry !== null &&
    isRegionEntryNode(entry) &&
    isConnectedEntry(entry) &&
    focusDomNodeVerified(entry)
  )
    return true
  const firstRoot = firstRendered(root, SLIDER_ROOT_SELECTOR)
  if (firstRoot === null) return false
  const title = firstRendered(firstRoot, SLIDER_TITLE_SELECTOR)
  if (title === null || !focusDomNodeVerified(title)) return false
  rememberSliderRegionEntry(title)

  return true
}

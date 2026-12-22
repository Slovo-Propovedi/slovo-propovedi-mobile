import { useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import {
  containsOrEquals,
  isRecord,
  isRenderedElement,
  readAppRoot,
  readQuery,
} from '../tab-cycle/webTabCycle.dom'
import { LIST_FOCUS_STOP_ATTRIBUTE } from './containerMarker'
import { focusSliderRegionEntry, sliderRootsIn } from './sliderRegionEntry'

const LIST_STOP_SELECTOR = `[${LIST_FOCUS_STOP_ATTRIBUTE}]`

type RegionEntryKind = 'list' | 'sliders'

interface RegionEntryPublisher {
  /** Focuses the region's remembered element, falling back to its first element. */
  focusEntry: (root: unknown) => boolean
  /** DOM anchor of the region, used to order it against the mini pill island. */
  getAnchor: (root: unknown) => unknown
  kind: RegionEntryKind
}

interface RegionEntryRecord extends RegionEntryPublisher {
  id: symbol
}

const registry = new Map<symbol, RegionEntryRecord>()

/**
 * Registers a content region's entry resolver for the current page.
 * @param publisher - Region anchor and entry focusing behaviour.
 * @returns Unregister callback.
 */
export const registerRegionEntry = (publisher: RegionEntryPublisher): (() => void) => {
  const id = Symbol(publisher.kind)
  registry.set(id, { ...publisher, id })

  return () => {
    registry.delete(id)
  }
}

/**
 * React binding of `registerRegionEntry`: registers while mounted on web and
 * keeps the latest publisher callbacks without re-registering per render.
 * @param publisher - Region anchor and entry focusing behaviour.
 * @param enabled - Whether the region may join the registry.
 */
export const useRegionEntryPublisher = (publisher: RegionEntryPublisher, enabled = true): void => {
  const publisherRef = useRef(publisher)
  useEffect(() => {
    publisherRef.current = publisher
  })
  useEffect(() => {
    if (!enabled || Platform.OS !== 'web') return
    return registerRegionEntry({
      focusEntry: root => publisherRef.current.focusEntry(root),
      getAnchor: root => publisherRef.current.getAnchor(root),
      kind: publisher.kind,
    })
  }, [enabled, publisher.kind])
}

const documentIndex = (root: unknown, node: unknown): number => {
  if (node === null || node === undefined || !isRenderedElement(node)) return -1

  return readQuery(root, '*').indexOf(node)
}

/**
 * Focuses the remembered entry of the content region preceding `anchor` (the
 * mini pill island) on the current page. Regions are tried nearest-first;
 * focus validation falls through stale hidden memory. When no publisher took
 * real focus, the sliders-region memory is tried, then false is returned so
 * the caller may let natural order proceed.
 * @param anchor - Preceding element the region must sit before (pill island).
 * @param root - Page root used for ordering and fallback resolution.
 * @returns True when a region element took real DOM focus.
 */
export const focusPreviousRegionEntry = (
  anchor: unknown,
  root: unknown = readAppRoot(),
): boolean => {
  const anchorIndex = readQuery(root, '*').indexOf(anchor)
  const candidates = [...registry.values()]
    .map(entry => ({ entry, index: documentIndex(root, entry.getAnchor(root)) }))
    .filter(({ index }) => index >= 0 && (anchorIndex < 0 || index < anchorIndex))
    .sort((left, right) => right.index - left.index)
  for (const { entry } of candidates) if (entry.focusEntry(root)) return true

  return focusSliderRegionEntry(root)
}

/**
 * Focuses the entry of the registered region that contains a tab stop (used
 * for forward Tab from the last cluster control into a content region).
 * @param tabStop - Next natural tab stop after the chrome.
 * @param root - Page root used by the region resolvers.
 * @returns True when a region entry took focus.
 */
export const focusRegionEntryFor = (tabStop: unknown, root: unknown = readAppRoot()): boolean => {
  const isListStop =
    isRecord(tabStop) &&
    typeof tabStop.closest === 'function' &&
    tabStop.closest(LIST_STOP_SELECTOR) !== null
  const containing = [...registry.values()].filter(entry => {
    // A list region owns only its roving rows: header controls inside the list
    // container (e.g. the playlist search slot) are page-top stops of their own.
    if (entry.kind === 'list' && !isListStop) return false
    const anchor = entry.getAnchor(root)

    return anchor !== null && anchor !== undefined && containsOrEquals(anchor, tabStop)
  })
  for (const entry of containing) if (entry.focusEntry(root)) return true
  const insideSlider = sliderRootsIn(root).some(sliderRoot => containsOrEquals(sliderRoot, tabStop))

  return insideSlider && focusSliderRegionEntry(root)
}

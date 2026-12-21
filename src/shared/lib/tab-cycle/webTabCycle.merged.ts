import { ARROW_HINT_CONTENT_ATTRIBUTE } from '../arrow-group/arrowHint'
import { readDomRect } from '../dom/readDomRect'
import { isRenderedElement, readQuery } from './webTabCycle.dom'

const TABBAR_CONTENT_SELECTOR = `[${ARROW_HINT_CONTENT_ATTRIBUTE}="tabbar"]`
const TABBAR_SEARCH_SELECTOR = '[role="tab"][aria-label="Поиск"]'

// Merged compact line: the only visible tab is the circle inside the island
// content; inactive slots stay mounted at zero width.
const findCollapsedTabStop = (tabbar: unknown): null | unknown => {
  const content = readQuery(tabbar, TABBAR_CONTENT_SELECTOR)[0] ?? tabbar
  const tabs = readQuery(content, '[role="tab"]').filter(isRenderedElement)
  const visible = tabs.find(tab => {
    const rect = readDomRect(tab)

    return rect !== null && rect.width > 0
  })

  return visible ?? tabs[0] ?? null
}

const findMergedSearchStop = (tabbar: unknown): null | unknown =>
  readQuery(tabbar, TABBAR_SEARCH_SELECTOR).find(isRenderedElement) ?? null

interface MergedBottomStop {
  kind: 'pill' | 'search' | 'tabbar'
  node: unknown
}

// Visual order of the merged bottom line: the stops are laid out side by side
// in the collapsed row (tab circle left, mini player centre, search right), so
// the cycle follows their on-screen x positions instead of DOM order.
const sortByVisualLeft = (stops: MergedBottomStop[]): MergedBottomStop[] => {
  const indexed = stops.map((stop, index) => {
    const rect = readDomRect(stop.node)

    return { index, left: rect === null ? null : rect.left, stop }
  })

  return indexed
    .sort((a, b) => {
      if (a.left === null || b.left === null || a.left === b.left) return a.index - b.index

      return a.left - b.left
    })
    .map(entry => entry.stop)
}

/**
 * Resolves the compact merged bottom line's stops: the collapsed tab circle,
 * the mini player and the detached search circle, ordered by their on-screen
 * left edge so the Tab cycle follows the visual row instead of DOM order.
 * @param tabbar - Tab bar container (already known to be in the merged pose).
 * @param pill - Mini player island, or null when nothing is playing.
 * @returns The tab circle stop node and the x-sorted bottom-line stops.
 */
export const resolveMergedBottomLine = (
  tabbar: unknown,
  pill: null | unknown,
): { bottomStops: MergedBottomStop[]; tabbarStop: null | unknown } => {
  const tabbarStop = findCollapsedTabStop(tabbar)
  const searchStop = findMergedSearchStop(tabbar)
  const bottomStops = sortByVisualLeft([
    ...(tabbarStop === null ? [] : [{ kind: 'tabbar' as const, node: tabbarStop }]),
    ...(pill === null ? [] : [{ kind: 'pill' as const, node: pill }]),
    ...(searchStop === null ? [] : [{ kind: 'search' as const, node: searchStop }]),
  ])

  return { bottomStops, tabbarStop }
}

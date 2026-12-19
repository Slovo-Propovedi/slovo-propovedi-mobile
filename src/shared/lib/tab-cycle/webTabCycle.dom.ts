const TABBABLE_SELECTOR = [
  '[role="button"]:not([aria-disabled="true"])',
  '[role="link"]:not([aria-disabled="true"])',
  '[role="tab"]:not([aria-disabled="true"])',
  '[role="menuitem"]:not([aria-disabled="true"])',
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled])',
  'textarea:not([disabled])',
  'select:not([disabled])',
].join(', ')

const OVERLAY_SELECTOR = '[role="menu"], [role="dialog"], [role="alertdialog"], [role="listbox"]'

// The tab bar ARIA group: its roving members (inactive tabs, the search pill)
// share the single native tab stop, so Tab from any of them exits the group at
// the same cycle position as the stop itself.
export const TABBAR_CYCLE_GROUP_SELECTOR = '[role="tablist"]'

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

export const readQuery = (root: unknown, selector: string): unknown[] => {
  if (!isRecord(root) || !('querySelectorAll' in root)) return []
  const query = root.querySelectorAll
  if (typeof query !== 'function') return []
  const result: unknown = query.call(root, selector)
  if (Array.isArray(result)) return result
  if (!isRecord(result) || !('length' in result)) return []
  const length = Reflect.get(result, 'length')
  if (typeof length !== 'number') return []
  const out: unknown[] = []
  for (let index = 0; index < length; index += 1) out.push(Reflect.get(result, index))

  return out
}

const hasHiddenStyle = (node: Record<string, unknown>): boolean =>
  isRecord(node.style) && (node.style.display === 'none' || node.style.visibility === 'hidden')

const hasHiddenRects = (node: Record<string, unknown>): boolean => {
  if (typeof node.getClientRects !== 'function') return false
  const rects = node.getClientRects()
  if (!isRecord(rects) || typeof rects.length !== 'number') return false

  return rects.length === 0
}

const hasHiddenAttribute = (node: Record<string, unknown>): boolean => {
  const getAttribute = node.getAttribute
  if (typeof getAttribute !== 'function') return false

  return getAttribute.call(node, 'tabindex') === '-1'
}

const isHiddenElement = (node: Record<string, unknown>): boolean =>
  node.hidden === true ||
  hasHiddenStyle(node) ||
  hasHiddenRects(node) ||
  ('offsetParent' in node && node.offsetParent === null)

// Visibility for roving entry members: they stay tabindex=-1 by design, so
// only real hiding and aria-hidden reject them.
export const isRenderedElement = (node: unknown): boolean => {
  if (!isRecord(node)) return false
  if (isHiddenElement(node)) return false
  const getAttribute = node.getAttribute
  if (typeof getAttribute === 'function' && getAttribute.call(node, 'aria-hidden') === 'true')
    return false

  return true
}

// Only an explicit tabindex=-1 attribute removes a node from focus; the
// .tabIndex property is -1 for every plain div in a real browser.
const isRenderedNode = (node: unknown): boolean =>
  isRenderedElement(node) && isRecord(node) && !hasHiddenAttribute(node)

export const firstRendered = (root: unknown, selector: string): null | unknown =>
  readQuery(root, selector).find(isRenderedNode) ?? null

export const renderedMatches = (root: unknown, selector: string): unknown[] =>
  readQuery(root, selector).filter(isRenderedNode)

export const findTabCycleTabbables = (root: unknown): unknown[] =>
  readQuery(root, TABBABLE_SELECTOR).filter(isRenderedNode)

export const findRenderedFocusables = (root: unknown): unknown[] =>
  readQuery(root, TABBABLE_SELECTOR).filter(isRenderedElement)

export const focusablesIn = (root: unknown): unknown[] =>
  readQuery(root, TABBABLE_SELECTOR).filter(isRenderedNode)

export const containsOrEquals = (node: unknown, target: unknown): boolean => {
  if (node === target) return true
  if (!isRecord(node) || typeof node.contains !== 'function') return false

  return node.contains(target) === true
}

export const findNodeIndex = (nodes: unknown[], target: unknown): number =>
  nodes.findIndex(node => containsOrEquals(node, target))

export const isInsideOverlay = (target: unknown): boolean => {
  if (!isRecord(target) || typeof target.closest !== 'function') return false

  return target.closest(OVERLAY_SELECTOR) !== null
}

export const focusDomNode = (node: unknown): boolean => {
  if (!isRecord(node) || typeof node.focus !== 'function') return false
  node.focus()

  return true
}

export const focusFirstTabbableIn = (root: unknown): boolean =>
  focusDomNode(findTabCycleTabbables(root)[0])

export const readAppRoot = (): unknown => {
  if (typeof document === 'undefined') return null
  if (typeof document.getElementById === 'function') {
    const root = document.getElementById('root')
    if (root !== null) return root
  }

  return document.body ?? null
}

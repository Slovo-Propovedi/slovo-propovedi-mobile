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

  return (
    getAttribute.call(node, 'tabindex') === '-1' ||
    getAttribute.call(node, 'aria-hidden') === 'true'
  )
}

const isRenderedNode = (node: unknown): boolean => {
  if (!isRecord(node)) return false
  if (node.hidden === true) return false
  if (hasHiddenStyle(node)) return false
  if (hasHiddenRects(node)) return false
  if ('offsetParent' in node && node.offsetParent === null) return false
  if (hasHiddenAttribute(node)) return false

  return !(typeof node.tabIndex === 'number' && node.tabIndex < 0)
}

export const firstRendered = (root: unknown, selector: string): null | unknown =>
  readQuery(root, selector).find(isRenderedNode) ?? null

export const findTabCycleTabbables = (root: unknown): unknown[] =>
  readQuery(root, TABBABLE_SELECTOR).filter(isRenderedNode)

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

export const readAppRoot = (): unknown => {
  if (typeof document === 'undefined') return null
  if (typeof document.getElementById === 'function') {
    const root = document.getElementById('root')
    if (root !== null) return root
  }

  return document.body ?? null
}

export const DEFAULT_DOM_FOCUSABLE_SELECTOR =
  'button:not([disabled]), [role="button"]:not([aria-disabled="true"]), [role="tab"]:not([aria-disabled="true"]), [role="menuitem"]:not([aria-disabled="true"])'

const readQuerySelectorAll = (container: unknown): ((selector: string) => unknown[]) | null => {
  if (typeof container !== 'object' || container === null) return null
  if (!('querySelectorAll' in container)) return null
  const query = Reflect.get(container, 'querySelectorAll')
  if (typeof query !== 'function') return null

  return (selector: string) => {
    const result: unknown = query.call(container, selector)

    return Array.isArray(result) ? result : Array.from(result as ArrayLike<unknown>)
  }
}

/**
 * Queries focusable member nodes inside a DOM container (browser) or a test
 * double exposing `querySelectorAll`.
 * @param container - Menu/pill container node.
 * @param selector - CSS selector of the group's members.
 * @returns Ordered member nodes.
 */
export const queryDomNodes = (
  container: unknown,
  selector: string = DEFAULT_DOM_FOCUSABLE_SELECTOR,
): unknown[] => {
  const query = readQuerySelectorAll(container)
  if (query === null) return []

  return query(selector)
}

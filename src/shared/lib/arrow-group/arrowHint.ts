export type ArrowHintGroup = 'pill' | 'slider' | 'tabbar'

export const ARROW_HINT_ATTRIBUTE = 'data-arrow-hint'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/**
 * Marks a roving arrow-group container so the focused member can show the
 * per-element arrow hint chip above itself.
 * @param node - Group container DOM node; non-DOM nodes are ignored.
 * @param group - Group kind selecting the hint wording.
 */
export const markArrowHintGroup = (node: unknown, group: ArrowHintGroup): void => {
  if (!isRecord(node)) return
  const setAttribute = node.setAttribute
  if (typeof setAttribute !== 'function') return
  setAttribute.call(node, ARROW_HINT_ATTRIBUTE, group)
}

/**
 * Resolves which arrow-driven group currently owns DOM focus, if any. The
 * group container itself (the pill island / tab bar) is not a member and shows
 * no chip; slider titles and cards do.
 * @param activeElement - Document's active element.
 * @returns The owning group kind, or null outside an arrow group member.
 */
export const resolveArrowHintGroup = (activeElement: unknown): ArrowHintGroup | null => {
  if (!isRecord(activeElement) || typeof activeElement.closest !== 'function') return null
  const container = activeElement.closest(`[${ARROW_HINT_ATTRIBUTE}]`)
  if (!isRecord(container) || typeof container.getAttribute !== 'function') return null
  const kind = container.getAttribute(ARROW_HINT_ATTRIBUTE)
  if (kind !== 'pill' && kind !== 'slider' && kind !== 'tabbar') return null
  if (kind !== 'slider' && container === activeElement) return null

  return kind
}

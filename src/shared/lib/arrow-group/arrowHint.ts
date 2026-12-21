export type ArrowHintGroup = 'pill' | 'tabbar'

export const ARROW_HINT_ATTRIBUTE = 'data-arrow-hint'
export const ARROW_HINT_CONTENT_ATTRIBUTE = 'data-arrow-hint-content'

interface ArrowHintOwner {
  container: unknown
  group: ArrowHintGroup
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const markGroupAttribute = (node: unknown, attribute: string, group: ArrowHintGroup): void => {
  if (!isRecord(node)) return
  const setAttribute = node.setAttribute
  if (typeof setAttribute !== 'function') return
  setAttribute.call(node, attribute, group)
}

/**
 * Marks a roving arrow-group container so the focused member can show the
 * per-element arrow hint chip above the group.
 * @param node - Group container DOM node; non-DOM nodes are ignored.
 * @param group - Group kind selecting the hint wording.
 */
export const markArrowHintGroup = (node: unknown, group: ArrowHintGroup): void => {
  markGroupAttribute(node, ARROW_HINT_ATTRIBUTE, group)
}

/**
 * Removes the arrow-group hint marker from a container, hiding its chip.
 * @param node - Group container DOM node; non-DOM nodes are ignored.
 */
export const clearArrowHintGroup = (node: unknown): void => {
  if (!isRecord(node)) return
  const removeAttribute = node.removeAttribute
  if (typeof removeAttribute !== 'function') return
  removeAttribute.call(node, ARROW_HINT_ATTRIBUTE)
}

/**
 * Applies the group hint marker state: marks the container while the group
 * owns arrow roving, clears it when the arrows are inactive.
 * @param node - Group container DOM node; non-DOM nodes are ignored.
 * @param group - Active hint group, or null to clear the marker.
 */
export const syncArrowHintGroup = (node: unknown, group: ArrowHintGroup | null): void => {
  if (group === null) {
    clearArrowHintGroup(node)

    return
  }
  markArrowHintGroup(node, group)
}

/**
 * Marks the group's inner content box (the tab bar's island) so the chip's
 * left edge aligns with the content instead of the full-width group container.
 * @param node - Inner content DOM node; non-DOM nodes are ignored.
 * @param group - Group kind selecting the hint wording.
 */
export const markArrowHintContent = (node: unknown, group: ArrowHintGroup): void => {
  markGroupAttribute(node, ARROW_HINT_CONTENT_ATTRIBUTE, group)
}

/**
 * Resolves which arrow-driven group currently owns DOM focus and its container
 * node (the pill island / tab bar). The container itself is not a member and
 * shows no chip. Sliders belong to the region chip, not this overlay.
 * @param activeElement - Document's active element.
 * @returns The owning group and container, or null outside a group member.
 */
export const resolveArrowHintOwner = (activeElement: unknown): ArrowHintOwner | null => {
  if (!isRecord(activeElement) || typeof activeElement.closest !== 'function') return null
  const container = activeElement.closest(`[${ARROW_HINT_ATTRIBUTE}]`)
  if (!isRecord(container) || typeof container.getAttribute !== 'function') return null
  const kind = container.getAttribute(ARROW_HINT_ATTRIBUTE)
  if (kind !== 'pill' && kind !== 'tabbar') return null
  if (container === activeElement) return null

  return { container, group: kind }
}

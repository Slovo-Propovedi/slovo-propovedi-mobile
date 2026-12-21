// DOM marker of the page header block: the heading row plus the row under it
// (the search field row or the first section title). The sticky region hint
// chip reads it to stay below the header while the header is in the viewport.
export const PAGE_HEADER_ATTRIBUTE = 'data-page-header'
export const PAGE_HEADER_SELECTOR = `[${PAGE_HEADER_ATTRIBUTE}]`

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/**
 * Marks a page header block DOM node so the sticky chip clamp keeps the chip
 * below it while the header intersects the viewport.
 * @param node - Header block DOM node; non-DOM nodes are ignored.
 */
export const markPageHeader = (node: unknown) => {
  if (!isRecord(node)) return
  const setAttribute = node.setAttribute
  if (typeof setAttribute !== 'function') return
  setAttribute.call(node, PAGE_HEADER_ATTRIBUTE, 'true')
}

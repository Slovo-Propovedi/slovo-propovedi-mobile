// Web DOM marker: every slider root carries `testID="slider-root"` and its
// section header button `testID="slider-title-button"`, so a slider can move
// keyboard focus to its own header or the neighbouring section's header
// without a page-level registry.
const SLIDER_ROOT_SELECTOR = '[data-testid="slider-root"]'
const SLIDER_TITLE_SELECTOR = '[data-testid="slider-title-button"]'

const findClosestRoot = (target: unknown): null | unknown => {
  if (typeof target !== 'object' || target === null || !('closest' in target)) return null
  const closest = Reflect.get(target, 'closest')
  if (typeof closest !== 'function') return null

  return closest.call(target, SLIDER_ROOT_SELECTOR) ?? null
}

/**
 * Resolves the slider root element that owns a DOM node.
 * @param target - Any node inside a slider (title, card, or root itself).
 * @returns The closest slider root, or null outside web DOM.
 */
export const findSliderRootNode = (target: unknown): null | unknown => findClosestRoot(target)

const readTitle = (root: unknown): null | unknown => {
  if (typeof root !== 'object' || root === null || !('querySelector' in root)) return null
  const query = Reflect.get(root, 'querySelector')
  if (typeof query !== 'function') return null

  return query.call(root, SLIDER_TITLE_SELECTOR) ?? null
}

/**
 * Finds the section header DOM node for a slide target: its own header
 * (`self`) or the previous/next slider's header in document order.
 * @param target - Focused slide (or any node inside a slider root).
 * @param direction - Which header to resolve.
 * @returns Header node, or null when outside web DOM or no neighbour exists.
 */
export const findSliderTitleNode = (
  target: unknown,
  direction: 'next' | 'prev' | 'self',
): null | unknown => {
  const root = findClosestRoot(target)
  if (root === null) return null
  if (direction === 'self') return readTitle(root)
  if (typeof document === 'undefined') return null
  const roots = document.querySelectorAll(SLIDER_ROOT_SELECTOR)
  const all = Array.from(roots)
  const index = all.findIndex(node => node === root)
  if (index < 0) return null
  const neighbour = all[index + (direction === 'next' ? 1 : -1)]
  if (neighbour === undefined) return null

  return readTitle(neighbour)
}

/**
 * Resolves the first or last slider's header in document order — used for the
 * outer-boundary wrap of the sliders block (first header Up / last card Down).
 * @param target - Any node inside a slider.
 * @param edge - Which outer slider header to resolve.
 * @returns Header node, or null when outside web DOM.
 */
export const findSliderEdgeTitleNode = (
  target: unknown,
  edge: 'first' | 'last',
): null | unknown => {
  const root = findClosestRoot(target)
  if (root === null) return null
  if (typeof document === 'undefined') return null
  const roots = Array.from(document.querySelectorAll(SLIDER_ROOT_SELECTOR))
  const edgeRoot = edge === 'first' ? roots[0] : roots[roots.length - 1]
  if (edgeRoot === undefined) return null

  return readTitle(edgeRoot)
}

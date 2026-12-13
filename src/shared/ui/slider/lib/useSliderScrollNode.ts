import { useCallback, useRef, useState } from 'react'
import { type ScrollableSlider } from './sliderScroll.types'

const isScrollableSlider = (instance: unknown): instance is ScrollableSlider =>
  typeof instance === 'object' && instance !== null && 'getScrollableNode' in instance

const resolveNode = (instance: null | ScrollableSlider): HTMLElement | null =>
  instance?.getScrollableNode?.() ?? null

/**
 * The real scrollable DOM node of a slider list.
 *
 * FlatList hands the ref a host instance, not the scroller itself, so the
 * scrollable node is resolved here once and published both as state (to drive
 * the touch attachment effect) and as a ref (for imperative scroll reads).
 */
export const useSliderScrollNode = (): {
  node: HTMLElement | null
  nodeRef: { current: HTMLElement | null }
  scrollRef: (instance: unknown) => void
} => {
  const nodeRef = useRef<HTMLElement | null>(null)
  const [node, setNode] = useState<HTMLElement | null>(null)

  const scrollRef = useCallback((instance: unknown) => {
    const resolved = resolveNode(isScrollableSlider(instance) ? instance : null)
    nodeRef.current = resolved
    setNode(resolved)
  }, [])

  return { node, nodeRef, scrollRef }
}

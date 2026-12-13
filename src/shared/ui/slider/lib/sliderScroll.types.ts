/**
 * ScrollLeft that reveals one column for focus roving, or null when the column
 * is outside the row. Computed by the layout owner, which knows the geometry.
 */
export type GetColumnScrollTarget = (columnIndex: number) => null | number

// Glides to the focus target of one column; false when the node is missing or
// the column does not exist.
export type GlideToOffset = (columnIndex: number) => boolean

export interface ScrollableSlider {
  getScrollableNode?: () => HTMLElement | null
}

export interface SliderScroll {
  glideToOffset: GlideToOffset
  onScroll: ((event: SliderScrollEvent) => void) | undefined
  scrollRef: (instance: unknown) => void
}

export interface SliderScrollEvent {
  nativeEvent: { contentOffset: { x: number } }
}

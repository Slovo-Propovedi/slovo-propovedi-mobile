// Glides to the snap offset of one column; false before the offsets are
// measured or when the index is out of range.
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

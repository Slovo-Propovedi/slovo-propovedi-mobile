import { type RefObject } from 'react'

/** Arrow-key intent in screen terms; the column-reverse layout is handled in math. */
export type SliderFocusDirection = 'down' | 'left' | 'right' | 'up'

/**
 * Imperative handle the slider root uses for arrow keys: it maps the keydown
 * target to its slide and moves real DOM focus (and the column into view).
 */
export interface SliderFocusHandle {
  columnCount: number
  findItemIndex: (target: unknown) => null | number
  focusItem: (globalIndex: number) => void
  itemCount: number
  rows: number
}

export type SliderFocusHandleRef = RefObject<null | SliderFocusHandle>

/** Element registration callback handed to one slide. */
export type SliderItemRef = (instance: unknown) => void

/** Stable per-slide registration callbacks, created once per global index. */
export type SliderItemRefGetter = (globalIndex: number) => SliderItemRef

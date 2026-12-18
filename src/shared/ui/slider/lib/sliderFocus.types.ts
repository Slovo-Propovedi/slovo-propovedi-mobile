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
  /** Focuses the slider's remembered entry card (last focused, else first). */
  focusEntry?: () => boolean
  focusItem: (globalIndex: number) => void
  /** Focuses the previous slider's remembered card, else its header (web Up from a header). */
  focusPreviousEntry?: (from: unknown) => boolean
  /** Focuses this slider's own section header (web Up from the first card). */
  focusTitle?: (from: unknown) => boolean
  /** Resolves the adjacent section header in document order (web Down from last card). */
  getAdjacentTitle?: (from: unknown, direction: 'next' | 'prev') => null | unknown
  itemCount: number
  rows: number
}

export type SliderFocusHandleRef = RefObject<null | SliderFocusHandle>

/** Element registration callback handed to one slide. */
export type SliderItemRef = (instance: unknown) => void

/** Stable per-slide registration callbacks, created once per global index. */
export type SliderItemRefGetter = (globalIndex: number) => SliderItemRef

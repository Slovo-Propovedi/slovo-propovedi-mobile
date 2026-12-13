import { type RefObject } from 'react'
import { type GlideByStep } from './sliderScroll.types'

export interface SliderKeyboardNavigationOptions {
  /** Step handle published by the slider list; null until its snap offsets exist. */
  glideByStepRef: RefObject<GlideByStep | null>
  /** Another surface (the expanded player) owns the arrow keys. */
  isSuspended: boolean
}

export interface SliderKeyboardNavigationProps {
  onKeyDown?: (event: unknown) => void
}

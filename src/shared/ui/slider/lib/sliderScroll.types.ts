import { type RefObject } from 'react'
import { type SliderStepDirection } from './webSliderFling'

// Imperative handle the slider root uses for ArrowLeft/ArrowRight:
// returns whether the step was taken (false at the end of the run).
export type GlideByStep = (direction: SliderStepDirection) => boolean

export interface ScrollableSlider {
  getScrollableNode?: () => HTMLElement | null
}

export type SliderGlideStepRef = RefObject<GlideByStep | null>

export interface SliderScroll {
  glideByStep: GlideByStep
  onScroll: ((event: SliderScrollEvent) => void) | undefined
  scrollRef: (instance: unknown) => void
}

export interface SliderScrollEvent {
  nativeEvent: { contentOffset: { x: number } }
}

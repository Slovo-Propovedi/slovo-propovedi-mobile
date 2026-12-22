import { type ViewInstance } from 'react-native'

/**
 * Android D-pad ordering registry of the listen sliders: headers and cards are
 * keyed by their explicit slider index (render order), never by mount order, so
 * boundary routes always resolve to the adjacent slider.
 */
export interface SliderDpadChain {
  getCardRef: (sliderIndex: number, ordinal: number) => (node: null | ViewInstance) => void
  getCardTag: (sliderIndex: number, ordinal: number) => number | undefined
  getFirstCardTag: (sliderIndex: number) => number | undefined
  getFirstHeaderNode: () => null | ViewInstance
  getFirstHeaderTag: () => number | undefined
  getHeaderRef: (sliderIndex: number) => (node: null | ViewInstance) => void
  getHeaderTag: (sliderIndex: number) => number | undefined
  getLastCardTag: (sliderIndex: number) => number | undefined
  getLastHeaderTag: () => number | undefined
  getLastSliderLastCardTag: () => number | undefined
  getNextHeaderTag: (sliderIndex: number) => number | undefined
  getPrevLastCardTag: (sliderIndex: number) => number | undefined
  registerShape: (sliderIndex: number, itemCount: number, rows: number) => () => void
}

export interface SliderDpadShape {
  itemCount: number
  rows: number
}

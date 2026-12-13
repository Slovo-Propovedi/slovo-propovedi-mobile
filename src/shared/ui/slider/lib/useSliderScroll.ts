import { type SliderFocusHandleRef } from './sliderFocus.types'
import { useSliderFocusHandle } from './useSliderFocusHandle'
import { useWebSliderScroll } from './useWebSliderScroll'

interface SliderFocusLayout {
  columnCount: number
  focusHandleRef: SliderFocusHandleRef
  itemCount: number
  rows: number
}

// Scroll engine and focus roving are one unit: a slide gaining focus must drive
// the very same glide a finger starts.
export const useSliderScroll = (
  snapOffsets: number[],
  maxTravelPx: number,
  focus: SliderFocusLayout,
) => {
  const { glideToOffset, onScroll, scrollRef } = useWebSliderScroll(snapOffsets, maxTravelPx)
  const { getItemRef } = useSliderFocusHandle({ ...focus, glideToOffset })

  return { getItemRef, onScroll, scrollRef }
}

import { isDpadNavigationPlatform } from '../../../lib/tv/isDpadNavigationPlatform'
import { type SliderFocusHandleRef } from './sliderFocus.types'
import { type GetColumnScrollTarget } from './sliderScroll.types'
import { useSliderDpadFocusScroll } from './useSliderDpadFocusScroll'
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
  getColumnScrollTarget: GetColumnScrollTarget,
) => {
  const {
    glideToOffset,
    onScroll,
    scrollRef: webScrollRef,
  } = useWebSliderScroll(snapOffsets, maxTravelPx, getColumnScrollTarget)
  const { getItemRef, getItemTabIndex, rememberItemFocus } = useSliderFocusHandle({
    ...focus,
    glideToOffset,
  })
  // Android's native focus engine would scroll the row minimally on every focus
  // move and fight the dead-zone formula, so the row hands its scroll to the
  // slide focus path instead (the list prop below turns the native one off).
  const focusScroll = useSliderDpadFocusScroll(getColumnScrollTarget, webScrollRef)

  return {
    getItemRef,
    getItemTabIndex,
    isNativeFocusScrollDisabled: isDpadNavigationPlatform(),
    onFocusColumn: focusScroll.onFocusColumn,
    onItemFocus: rememberItemFocus,
    onScroll,
    scrollRef: focusScroll.scrollRef,
  }
}

import {
  type SliderKeyboardNavigationOptions,
  type SliderKeyboardNavigationProps,
} from './useSliderKeyboardNavigation.types'

// Native has no hardware keyboard arrows: the slider must not claim them.
export const useSliderKeyboardNavigation = (
  _options: SliderKeyboardNavigationOptions,
): SliderKeyboardNavigationProps => ({})

import {
  type SliderKeyboardNavigationOptions,
  type SliderKeyboardNavigationProps,
} from './useSliderKeyboardNavigation.types'

// TypeScript fallback - Metro/Webpack pick the platform file at runtime.
export const useSliderKeyboardNavigation = (
  _options: SliderKeyboardNavigationOptions,
): SliderKeyboardNavigationProps => ({})

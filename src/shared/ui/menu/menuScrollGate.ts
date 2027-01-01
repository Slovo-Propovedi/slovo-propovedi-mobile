import { type SharedValue } from 'react-native-reanimated'

export type MenuScrollGateDecision = 'activate' | 'fail'

export interface MenuScrollGateValues extends MenuScrollValues {
  gateResolved: SharedValue<boolean>
  touchStartY: SharedValue<number>
}

export interface MenuScrollValues {
  scrollMax: SharedValue<number>
  scrollY: SharedValue<number>
}

/**
 * Edge gate of a scrolling menu's pan: the inner native scroll owns every
 * movement until it sits at an edge and the finger keeps pulling beyond it
 * (top + pull down, bottom + pull up). Every other movement fails the pan at
 * once so the native scroll starts on the first pixel. Worklet-safe.
 * @param params - Live scroll position, scrollable range and finger travel.
 * @param params.maxScroll - Scrollable overflow (content − viewport height, >= 0).
 * @param params.scrollY - Current inner scroll offset in px.
 * @param params.translationY - Downward-positive pull since touch-down, in px.
 * @returns `activate` when pulling past an edge, otherwise `fail`.
 */
export const getMenuScrollGateDecision = ({
  maxScroll,
  scrollY,
  translationY,
}: {
  maxScroll: number
  scrollY: number
  translationY: number
}): MenuScrollGateDecision => {
  'worklet'
  if (translationY > 0) return scrollY <= 0 ? 'activate' : 'fail'
  if (translationY < 0) return scrollY >= maxScroll ? 'activate' : 'fail'

  return 'fail'
}

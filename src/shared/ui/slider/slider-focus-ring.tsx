import { Platform } from 'react-native'
import { FocusRing } from '../focus-ring/FocusRing'

export const SLIDER_FOCUS_RING_TEST_ID = 'slider-focus-ring'

// Slider-specific entry point to the shared overlay ring: web and Android both
// mount it on keyboard/D-pad focus, iOS keeps the system's own focus visuals.
// `radius` matches the radius of the element the ring wraps.
export const SliderFocusRing = ({ radius }: { radius: number }) => {
  if (Platform.OS === 'ios') return null

  return <FocusRing radius={radius} testID={SLIDER_FOCUS_RING_TEST_ID} />
}

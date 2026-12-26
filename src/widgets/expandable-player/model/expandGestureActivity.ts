import { makeMutable } from 'react-native-reanimated'

/**
 * UI-thread mirror of whether a drag currently owns the expand/collapse
 * flight. Gesture worklets write it synchronously so the JS settle guard and
 * the UI-thread reconciliation reaction can prove that a settle callback is
 * arriving after a new drag took over.
 */
export const expandGestureActiveSv = makeMutable(false)

/**
 * Worklet-safe activity write shared by both player pan gestures.
 * @param active - Whether a drag currently owns the flight.
 */
export const setExpandGestureActive = (active: boolean) => {
  'worklet'
  expandGestureActiveSv.value = active
}

import { makeMutable } from 'react-native-reanimated'

/**
 * UI-thread mirror of whether a drag currently owns the expand/collapse
 * flight. Gesture worklets write it synchronously so the JS settle guard and
 * the UI-thread reconciliation reaction can prove that a settle callback is
 * arriving after a new drag took over.
 */
export const expandGestureActiveSv = makeMutable(false)

/**
 * Resting end (0 or 1) the UI-thread progress actually reached, or -1 when no
 * rest was reached / it was already consumed. A JS read of `progress.value`
 * can lag a UI-thread settle, so the atom-flip layout effect uses this marker
 * to avoid restarting a timing that already finished.
 */
export const progressRestTargetSv = makeMutable(-1)

/**
 * Worklet-safe activity write shared by both player pan gestures.
 * @param active - Whether a drag currently owns the flight.
 */
export const setExpandGestureActive = (active: boolean) => {
  'worklet'
  expandGestureActiveSv.value = active
}

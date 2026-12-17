import { useEffect } from 'react'
import { BackHandler } from 'react-native'

/**
 * Hardware Back during an active tour ends the whole tour through the same
 * action as the close/Done control, and consumes the event so the screen below
 * never navigates back. Modal-hosted tour cards already route Back through the
 * modal's `onRequestClose`; this layer covers the pass-through wait layer and
 * overlay-hidden phases, where no modal window owns the key.
 * @param enabled - Whether a tour is currently active.
 * @param onBack - Finish action (the tour's end action).
 */
export const useTourBackHandler = (enabled: boolean, onBack: () => void) => {
  useEffect(() => {
    if (!enabled) return
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack()
      return true
    })
    return () => subscription.remove()
  }, [enabled, onBack])
}

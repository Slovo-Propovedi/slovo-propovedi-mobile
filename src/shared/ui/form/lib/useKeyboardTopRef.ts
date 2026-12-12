import { useEffect, useRef } from 'react'
import { Keyboard, type KeyboardEvent } from 'react-native'

/**
 * Tracks the top edge of the on-screen keyboard in window coordinates (dp) in a
 * ref: focus handlers read the current value without a re-render, which keeps
 * the form scroll handler stable. Zero while the keyboard is hidden.
 *
 * The top edge (`endCoordinates.screenY`), not the height, is the datum the
 * scroll needs: on edge-to-edge Android the window includes the system nav bar
 * while the keyboard height excludes it, so `windowHeight - height` would
 * extend the visible area under the keyboard.
 */
export const useKeyboardTopRef = () => {
  const keyboardTopRef = useRef(0)

  useEffect(() => {
    const handleShow = (event: KeyboardEvent) => {
      keyboardTopRef.current = event.endCoordinates.screenY
    }
    const handleHide = () => {
      keyboardTopRef.current = 0
    }
    const subscriptions = [
      Keyboard.addListener('keyboardWillShow', handleShow),
      Keyboard.addListener('keyboardDidShow', handleShow),
      Keyboard.addListener('keyboardWillHide', handleHide),
      Keyboard.addListener('keyboardDidHide', handleHide),
    ]

    return () => {
      for (const subscription of subscriptions) subscription.remove()
    }
  }, [])

  return keyboardTopRef
}

import { useEffect, useRef } from 'react'
import { Keyboard, type KeyboardEvent } from 'react-native'

/**
 * Tracks the on-screen keyboard height in a ref: focus handlers read the current
 * value without a re-render, which keeps the form scroll handler stable. Zero
 * while the keyboard is hidden. Read by the Android scroll path (and the
 * fallback for when the native iOS responder is unavailable).
 */
export const useKeyboardHeightRef = () => {
  const keyboardHeightRef = useRef(0)

  useEffect(() => {
    const handleShow = (event: KeyboardEvent) => {
      keyboardHeightRef.current = event.endCoordinates.height
    }
    const handleHide = () => {
      keyboardHeightRef.current = 0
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

  return keyboardHeightRef
}

import { type MutableRefObject, type RefObject, useEffect } from 'react'
import { type TextInputInstance } from 'react-native'
import { dismissSearchField } from './dismissSearchField'

interface SearchFieldVisibilityParams {
  /** One-shot caret request the open-search button sets before the reveal. */
  focusOnRevealRef?: MutableRefObject<boolean>
  /** The pill's text input instance. */
  inputRef: RefObject<null | TextInputInstance>
  /** Whether the field currently owns focus. */
  isFocused: boolean
  /** Whether the field is on screen. */
  isVisible: boolean
  /** Clears the page-level focus flag when the field hides. */
  setFocused: (isFocused: boolean) => void
  /** Stops an active voice session when the field hides. */
  stopListening: () => void
}

/**
 * Visibility and focus effects of the in-flow search field. A page-driven blur
 * (the scroll worklet flips the flag) drops native focus and the keyboard, and
 * hiding drops the voice session with them; an imperative reveal may claim the
 * caret once, while a scroll reveal never moves it. The caret request is consumed
 * on use, so it cannot leak into a later reveal.
 * @param params - Field instance, focus/visibility flags and the hide callbacks.
 * @param params.focusOnRevealRef - One-shot caret request set by the open button.
 * @param params.inputRef - The pill's text input instance.
 * @param params.isFocused - Whether the field currently owns focus.
 * @param params.isVisible - Whether the field is on screen.
 * @param params.setFocused - Clears the page-level focus flag on hide.
 * @param params.stopListening - Stops an active voice session on hide.
 */
export const useSearchFieldVisibility = ({
  focusOnRevealRef,
  inputRef,
  isFocused,
  isVisible,
  setFocused,
  stopListening,
}: SearchFieldVisibilityParams) => {
  // A native blur already left the field unfocused, so the helper's own guard
  // keeps another field's keyboard intact.
  useEffect(() => {
    if (isFocused) return

    dismissSearchField(inputRef.current)
  }, [inputRef, isFocused])

  useEffect(() => {
    if (isVisible) return

    stopListening()
    dismissSearchField(inputRef.current)
    setFocused(false)
    // `stopListening` is rebuilt by the feature hook on every render; only the
    // visibility transition should run this side effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stopListening identity is not stable, the effect is keyed to visibility
  }, [isVisible])

  useEffect(() => {
    if (!isVisible || !focusOnRevealRef?.current) return

    focusOnRevealRef.current = false
    inputRef.current?.focus()
  }, [focusOnRevealRef, inputRef, isVisible])
}

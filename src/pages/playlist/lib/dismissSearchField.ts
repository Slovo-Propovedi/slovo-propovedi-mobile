import { Keyboard, type TextInputInstance } from 'react-native'

/**
 * Drops native focus and the soft keyboard from the playlist search field.
 * The native focus check keeps a page-driven dismissal from hiding the keyboard
 * of a field the user already moved to (a native blur leaves this one
 * unfocused, so there is nothing to dismiss).
 * @param input - The pill's text input instance, if mounted.
 */
export const dismissSearchField = (input: null | TextInputInstance): void => {
  if (!input?.isFocused()) return

  Keyboard.dismiss()
  input.blur()
}

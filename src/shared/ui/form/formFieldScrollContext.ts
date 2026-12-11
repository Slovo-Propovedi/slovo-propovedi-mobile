import { createContext, useContext } from 'react'
import { type FocusEvent } from 'react-native'

/**
 * Brings a focused field above the keyboard inside a `FormScrollView`. The form
 * reads the field's native node handle from the focus event: iOS forwards it to
 * RN's `scrollResponderScrollNativeHandleToKeyboard`, while Android measures the
 * field manually against the keyboard height.
 *
 * Null outside a form scroll view, where fields keep their native focus
 * behaviour without extra scrolling.
 */
const FormFieldScrollContext = createContext<((event: FocusEvent) => void) | null>(null)

/** Focus handler for a text field inside a `FormScrollView`. */
export const useFormFieldScroll = () => useContext(FormFieldScrollContext)

export const FormFieldScrollProvider = FormFieldScrollContext.Provider

import { useAction } from '@reatom/npm-react'
import { useCallback } from 'react'
import { Platform } from 'react-native'
import { setSearchFieldFocused } from 'features/sermon-search'

/**
 * Reports the page field's focus on mobile web. The search route reads the flag
 * as its keyboard-lift suppression gate: while the field is focused the chrome
 * stays parked under the keyboard instead of riding above it, and once the
 * field blurs the web lift goes back to compensating the Safari toolbar band.
 * Native never writes the flag — its suppression is route-mounted. Both layouts
 * report focus: the typing surface is the same in each, and the wide tab island
 * sits at the top regardless.
 * @returns Reporter for the page field's focus transitions.
 */
export const useWebSearchFocus = () => {
  const writeFocus = useAction(setSearchFieldFocused)

  return useCallback(
    (focused: boolean) => {
      if (Platform.OS !== 'web') return

      writeFocus(focused)
    },
    [writeFocus],
  )
}

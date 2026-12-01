import { useAction } from '@reatom/npm-react'
import { useCallback, useEffect } from 'react'
import { Platform } from 'react-native'
import { setSearchFieldFocused } from 'features/sermon-search'
import { useIsWideLayout } from 'shared/ui/layout'

/**
 * Reports the page field's focus on mobile web. The search route reads the flag
 * as its keyboard-lift suppression gate: while the field is focused the chrome
 * stays parked under the keyboard instead of riding above it, and once the
 * field blurs the web lift goes back to compensating the Safari toolbar band.
 * Native never writes the flag — its suppression is route-mounted. The wide bar
 * sits at the top of the screen and is exempt.
 * @returns Reporter for the page field's focus transitions.
 */
export const useWebSearchFocus = () => {
  const writeFocus = useAction(setSearchFieldFocused)
  const isWide = useIsWideLayout()

  // Resizing into the wide layout while focused must drop the gate: the
  // top-pinned wide bar never lifts, so the web suppression no longer applies.
  useEffect(() => {
    if (isWide) writeFocus(false)
  }, [isWide, writeFocus])

  return useCallback(
    (focused: boolean) => {
      if (Platform.OS !== 'web' || isWide) return

      writeFocus(focused)
    },
    [isWide, writeFocus],
  )
}

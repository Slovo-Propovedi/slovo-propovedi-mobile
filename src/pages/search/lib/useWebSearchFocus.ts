import { useAction } from '@reatom/npm-react'
import { useCallback, useEffect } from 'react'
import { Platform } from 'react-native'
import { setSearchFieldFocused } from 'features/sermon-search'
import { useIsWideLayout } from 'shared/ui/layout'

/**
 * Hides the compact floating chrome while the page field is focused on mobile
 * web. Web cannot keep the chrome under the keyboard (the keyboard lift stays
 * there for the Safari toolbar band), so the focused field retracts the tab
 * island and tucks the mini player instead of letting them ride above the
 * keyboard. Native never writes the flag: its lift suppression keeps the chrome
 * under the keyboard. The wide bar sits at the top of the screen and is exempt.
 * @returns Reporter for the page field's focus transitions.
 */
export const useWebSearchFocus = () => {
  const writeFocus = useAction(setSearchFieldFocused)
  const isWide = useIsWideLayout()

  // Resizing into the wide layout while focused must hand the top-pinned bar
  // back: the focus flag only retracts the compact chrome.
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

import { useAction } from '@reatom/npm-react'
import { useCallback } from 'react'
import { type KeyDownEvent, Platform } from 'react-native'
import { isWebNavigationKey } from './focusModality'
import { armKeyboardFocus, disarmKeyboardFocus } from './isKeyboardFocus'

interface FocusModalityRootProps {
  onKeyDownCapture?: (event: KeyDownEvent) => void
  onTouchStart?: () => void
}

/**
 * Root-level touch/key listeners that drive the Android focus modality: a
 * hardware navigation key (including Tab, which the `onHWKeyEvent` map omits)
 * arms keyboard mode, a touch press disarms it. Web uses DOM window listeners
 * instead; `disarmKeyboardFocus` ignores TV, so a stray touch never drops TV
 * rings.
 * @returns View props to spread on the app root (empty outside Android).
 */
export const useFocusModalityRoot = (): FocusModalityRootProps => {
  const armFocus = useAction(armKeyboardFocus)
  const disarmFocus = useAction(disarmKeyboardFocus)
  const handleKeyDown = useCallback(
    (event: KeyDownEvent) => {
      if (isWebNavigationKey(event.nativeEvent)) armFocus('keyboard')
    },
    [armFocus],
  )
  const handleTouchStart = useCallback(() => disarmFocus(), [disarmFocus])

  if (Platform.OS !== 'android') return {}

  return { onKeyDownCapture: handleKeyDown, onTouchStart: handleTouchStart }
}

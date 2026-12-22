import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { useIsKeyboardFocus } from 'shared/lib/focus-visibility'
import { focusDomNode } from 'shared/lib/tab-cycle'
import { isNonTouchPlatform, isTVPlatform, requestNativeFocus } from 'shared/lib/tv'

const shouldFocusOnOpen = (isKeyboardFocus: boolean): boolean =>
  Platform.OS === 'web' ? isNonTouchPlatform() && isKeyboardFocus : isTVPlatform()

/**
 * Keyboard arrival entry focus of the settings page: desktop web focuses the
 * first item only when the page was opened with keyboard modality (a pointer
 * open keeps natural focus), touch web never autofocuses, and TV asks the
 * native focus engine for the first item. The decision is snapshotted on mount
 * so later Tab presses never steal focus back.
 * @returns Ref callback for the first settings item.
 */
export const useSettingsOpenFocus = (): ((node: null | ViewInstance) => void) => {
  const isKeyboardFocus = useIsKeyboardFocus()
  const [shouldFocus] = useState(() => shouldFocusOnOpen(isKeyboardFocus))
  const hasFocusedRef = useRef(false)
  const [node, setNode] = useState<null | ViewInstance>(null)

  useEffect(() => {
    if (node === null || !shouldFocus || hasFocusedRef.current) return
    hasFocusedRef.current = true
    if (Platform.OS === 'web') focusDomNode(node)
    else requestNativeFocus(node)
  }, [node, shouldFocus])

  return useCallback((next: null | ViewInstance) => setNode(next), [])
}

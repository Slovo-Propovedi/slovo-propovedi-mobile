import { type ReactNode, type RefObject, useEffect, useState } from 'react'
import { type StyleProp, TVFocusGuideView, type ViewInstance, type ViewStyle } from 'react-native'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'

type FocusClaim = 'explicit' | 'none' | 'scope'

/**
 * TV focus scope of one open modal: a focus guide that traps D-pad arrows inside
 * the modal and, after the first non-empty layout, claims the native focus onto
 * the explicit `initialFocusRef` control when given, otherwise onto the first
 * focusable control. Off TV the children render untouched, so web and touch
 * layouts stay byte-identical.
 * @param root0 - Scope props.
 * @param root0.children - Modal content with its buttons.
 * @param root0.initialFocusRef - Explicit control to receive the initial focus
 * (the modal's primary action); omitted → first focusable control.
 * @param root0.style - Optional layout style for the guide wrapper.
 */
export const TvModalFocusScope = ({
  children,
  initialFocusRef,
  style,
}: {
  children: ReactNode
  initialFocusRef?: RefObject<null | ViewInstance>
  style?: StyleProp<ViewStyle>
}) => {
  const [focusClaim, setFocusClaim] = useState<FocusClaim>('none')

  useEffect(() => {
    if (focusClaim !== 'explicit') return
    requestNativeFocus(initialFocusRef?.current)
  }, [focusClaim, initialFocusRef])

  if (!isTVPlatform()) return <>{children}</>

  return (
    <TVFocusGuideView
      autoFocus
      trapFocusUp
      style={style}
      trapFocusDown
      trapFocusLeft
      trapFocusRight
      hasTVPreferredFocus={focusClaim === 'scope'}
      onLayout={event => {
        if (focusClaim !== 'none' || event.nativeEvent.layout.height <= 0) return
        setFocusClaim(initialFocusRef?.current == null ? 'scope' : 'explicit')
      }}
    >
      {children}
    </TVFocusGuideView>
  )
}

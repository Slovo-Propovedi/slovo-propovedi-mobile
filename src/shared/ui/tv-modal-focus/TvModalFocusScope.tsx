import { type ReactNode, useState } from 'react'
import { type StyleProp, TVFocusGuideView, type ViewStyle } from 'react-native'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'

/**
 * TV focus scope of one open modal: a focus guide that traps D-pad arrows inside
 * the modal and, after the first non-empty layout, claims the native focus onto
 * the first focusable control. Off TV the children render untouched, so web and
 * touch layouts stay byte-identical.
 * @param root0 - Scope props.
 * @param root0.children - Modal content with its buttons.
 * @param root0.style - Optional layout style for the guide wrapper.
 */
export const TvModalFocusScope = ({
  children,
  style,
}: {
  children: ReactNode
  style?: StyleProp<ViewStyle>
}) => {
  const [isFocusReady, setFocusReady] = useState(false)

  if (!isTVPlatform()) return <>{children}</>

  return (
    <TVFocusGuideView
      autoFocus
      trapFocusUp
      trapFocusDown
      trapFocusLeft
      style={style}
      trapFocusRight
      hasTVPreferredFocus={isFocusReady}
      onLayout={event => {
        if (!isFocusReady && event.nativeEvent.layout.height > 0) setFocusReady(true)
      }}
    >
      {children}
    </TVFocusGuideView>
  )
}

import { type ReactNode } from 'react'
import { TVFocusGuideView } from 'react-native'

/**
 * TV focus scope of one open menu. The guide receives the one-shot preferred
 * focus after layout (autoFocus moves it to the first focusable item), and its
 * arrow traps keep roving inside the item list, clamped at both ends.
 * @param props - Guide content and one-shot focus arming.
 * @param props.children - Menu items.
 * @param props.hasTVPreferredFocus - Requests focus on the first item once laid out.
 */
export const MenuFocusTrap = ({
  children,
  hasTVPreferredFocus,
}: {
  children: ReactNode
  hasTVPreferredFocus: boolean
}) => (
  <TVFocusGuideView
    autoFocus
    trapFocusUp
    trapFocusDown
    trapFocusLeft
    trapFocusRight
    hasTVPreferredFocus={hasTVPreferredFocus}
  >
    {children}
  </TVFocusGuideView>
)

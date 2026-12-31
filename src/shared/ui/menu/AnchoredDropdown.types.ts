import { type ReactNode, type RefObject } from 'react'
import { type StyleProp, type ViewInstance, type ViewStyle } from 'react-native'
import { type AnchorRect } from './anchorRect'
import { type MenuPlacement } from './computeMenuPosition'

export interface AnchoredDropdownProps {
  anchor: AnchorRect | null
  anchorRef?: RefObject<null | ViewInstance>
  children: ReactNode
  gap?: number
  /** Web arrows: leading focusable items rendered as the primary grid row. */
  gridItemCount?: number
  menuStyle?: StyleProp<ViewStyle>
  onClose: () => void
  placement?: MenuPlacement
  /** TV: menu trigger to refocus after the menu closes. */
  returnFocusRef?: RefObject<null | ViewInstance>
  testID?: string
  visible: boolean
}

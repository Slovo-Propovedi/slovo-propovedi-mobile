import { type ReactNode, type RefObject } from 'react'
import {
  type LayoutChangeEvent,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { type GestureType } from 'react-native-gesture-handler'
import { type AnimatedStyle } from 'react-native-reanimated'
import { type AnchorRect } from './anchorRect'
import { type MenuPlacement, type MenuPosition } from './computeMenuPosition'
import { type MenuTouchGlowProps } from './MenuTouchGlow'
import { type MenuViewport } from './menuViewport'

export interface AnchoredDropdownContentProps {
  animatedStyle: StyleProp<AnimatedStyle<ViewStyle>>
  children: ReactNode
  contentAnimatedStyle: StyleProp<AnimatedStyle<ViewStyle>>
  glow: MenuTouchGlowProps
  isFocusReady: boolean
  isMeasured: boolean
  isOpen: boolean
  isTV: boolean
  maxHeight: number
  menuProps: { onKeyDown: (event: unknown) => void; ref: (node: null | ViewInstance) => void }
  menuStyle?: StyleProp<ViewStyle>
  onClose: () => void
  onLayout: (event: LayoutChangeEvent) => void
  panGesture: GestureType | null
  position: MenuPosition
  radiusStyle: StyleProp<AnimatedStyle<ViewStyle>>
  shapeStyle: StyleProp<AnimatedStyle<ViewStyle>>
  testID?: string
  viewport: MenuViewport
}

export interface AnchoredDropdownProps {
  anchor: AnchorRect | null
  /**
   * Distance in px from the anchor button's right edge to its trigger glyph's
   * right edge; aligns the grid right edge with that glyph edge (default 0).
   */
  anchorContentInset?: number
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

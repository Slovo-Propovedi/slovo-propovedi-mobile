import { type SharedValue } from 'react-native-reanimated'
import { type AnchorRect } from './anchorRect'
import { type MenuDragValues } from './useMenuDragValues'

export interface MenuAnimatedStylesParams {
  anchorRect: AnchorRect | null
  cornerS: SharedValue<number>
  dimOpacity: SharedValue<number>
  drag: MenuDragValues
  menuHeight: number
  menuWidth: number
  opacity: SharedValue<number>
  pin?: 'bottom' | 'top'
  pivotX: SharedValue<number>
  pivotY: SharedValue<number>
  progress: SharedValue<number>
}

import { type Ionicons, type MaterialCommunityIcons } from '@expo/vector-icons'
import { type ComponentProps } from 'react'

/** Grouped menu content; the flat `items` prop stays accepted as one group. */
export interface MenuDropdownModel {
  groups?: ReadonlyArray<ReadonlyArray<MenuItem>>
  primaryActions?: ReadonlyArray<MenuPrimaryAction>
}

export type MenuItem = IoniconMenuItem | MaterialMenuItem

export type MenuPrimaryAction = IoniconPrimaryAction | MaterialPrimaryAction

// Family-discriminated so a Material Community glyph name never leaks into the
// Ionicons branch (and vice versa).
interface IoniconMenuItem extends MenuItemBase {
  icon?: ComponentProps<typeof Ionicons>['name']
  iconFamily?: 'ionicons'
}

interface IoniconPrimaryAction extends MenuPrimaryActionBase {
  icon: ComponentProps<typeof Ionicons>['name']
  iconFamily?: 'ionicons'
}

interface MaterialMenuItem extends MenuItemBase {
  icon: ComponentProps<typeof MaterialCommunityIcons>['name']
  iconFamily: 'material-community'
}

interface MaterialPrimaryAction extends MenuPrimaryActionBase {
  icon: ComponentProps<typeof MaterialCommunityIcons>['name']
  iconFamily: 'material-community'
}

interface MenuItemBase {
  disabled?: boolean
  onPress: () => void
  /** Muted secondary line under the title. */
  subtitle?: string
  text: string
}

interface MenuPrimaryActionBase {
  disabled?: boolean
  label: string
  onPress: () => void
}

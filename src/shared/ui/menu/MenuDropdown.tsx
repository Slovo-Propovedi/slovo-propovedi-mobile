import { type Ionicons, type MaterialCommunityIcons } from '@expo/vector-icons'
import { type ComponentProps, Fragment, type ReactElement, type RefObject } from 'react'
import { StyleSheet, type ViewInstance } from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { RADIUSES } from '../theme/themed'
import { AnchoredDropdown } from './AnchoredDropdown'
import { type AnchorRect } from './anchorRect'
import { MenuDropdownItem } from './MenuDropdownItem'

export type MenuItem = IoniconMenuItem | MaterialMenuItem

// Family-discriminated so a Material Community glyph name never leaks into the
// Ionicons branch (and vice versa).
interface IoniconMenuItem extends MenuItemBase {
  icon?: ComponentProps<typeof Ionicons>['name']
  iconFamily?: 'ionicons'
}

interface MaterialMenuItem extends MenuItemBase {
  icon: ComponentProps<typeof MaterialCommunityIcons>['name']
  iconFamily: 'material-community'
}

interface MenuItemBase {
  disabled?: boolean
  onPress: () => void
  text: string
}

const MENU_MIN_WIDTH = 180

export const MenuDropdown = ({
  anchor,
  anchorRef,
  items,
  onClose,
  placement = 'above',
  renderItem,
  returnFocusRef,
  visible,
}: {
  anchor: AnchorRect | null
  anchorRef?: RefObject<null | ViewInstance>
  items: ReadonlyArray<MenuItem>
  onClose: () => void
  /** Side of the anchor the menu prefers to open on; defaults to `above`. */
  placement?: 'above' | 'below'
  /** Wraps each rendered row; falls back to the bare row when omitted. */
  renderItem?: (row: ReactElement, item: MenuItem) => ReactElement
  /** TV: menu trigger to refocus after the menu closes. */
  returnFocusRef?: RefObject<null | ViewInstance>
  visible: boolean
}) => {
  const { currentTheme } = useTheme()

  // Esc handling lives in the AnchoredDropdown primitive (shared by all menus).
  return (
    <AnchoredDropdown
      anchor={anchor}
      onClose={onClose}
      visible={visible}
      anchorRef={anchorRef}
      placement={placement}
      returnFocusRef={returnFocusRef}
      menuStyle={[styles.menu, { backgroundColor: currentTheme.surface }]}
    >
      {items.map((item, index) => {
        const row = <MenuDropdownItem item={item} onClose={onClose} theme={currentTheme} />
        return (
          <Fragment key={`${item.text}-${index}`}>
            {renderItem ? renderItem(row, item) : row}
          </Fragment>
        )
      })}
    </AnchoredDropdown>
  )
}

const styles = StyleSheet.create({
  menu: {
    borderRadius: RADIUSES.middle,
    boxShadow: '0px 0px 8px rgba(0,0,0,0.25)',
    elevation: 101,
    minWidth: MENU_MIN_WIDTH,
    zIndex: 101,
  },
})

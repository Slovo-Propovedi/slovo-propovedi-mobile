import { type ReactElement, type RefObject } from 'react'
import { StyleSheet, type ViewInstance } from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { AnchoredDropdown } from './AnchoredDropdown'
import { type AnchorRect } from './anchorRect'
import { MENU_CORNER_RADIUS, MENU_MAX_PRIMARY_ACTIONS } from './menuConstants'
import { MenuDropdownContent } from './MenuDropdownContent'
import { type MenuDropdownModel, type MenuItem, type MenuPrimaryAction } from './menuTypes'

const MENU_MIN_WIDTH = 180

export const MenuDropdown = ({
  anchor,
  anchorContentInset,
  anchorRef,
  groups,
  items,
  onClose,
  placement = 'above',
  primaryActions,
  renderItem,
  renderPrimaryAction,
  returnFocusRef,
  visible,
}: MenuDropdownModel & {
  anchor: AnchorRect | null
  /**
   * Distance in px from the anchor button's right edge to its trigger glyph's
   * right edge; aligns the grid right edge with that glyph edge (default 0).
   */
  anchorContentInset?: number
  anchorRef?: RefObject<null | ViewInstance>
  items?: ReadonlyArray<MenuItem>
  onClose: () => void
  /** Side of the anchor the menu prefers to open on; defaults to `above`. */
  placement?: 'above' | 'below'
  /** Wraps each rendered row; falls back to the bare row when omitted. */
  renderItem?: (row: ReactElement, item: MenuItem) => ReactElement
  /** Wraps each rendered primary action tile; falls back to the bare tile. */
  renderPrimaryAction?: (tile: ReactElement, action: MenuPrimaryAction) => ReactElement
  /** TV: menu trigger to refocus after the menu closes. */
  returnFocusRef?: RefObject<null | ViewInstance>
  visible: boolean
}) => {
  const { currentTheme } = useTheme()
  const gridItemCount = primaryActions
    ? Math.min(primaryActions.length, MENU_MAX_PRIMARY_ACTIONS)
    : 0

  // Esc handling lives in the AnchoredDropdown primitive (shared by all menus).
  return (
    <AnchoredDropdown
      anchor={anchor}
      onClose={onClose}
      visible={visible}
      anchorRef={anchorRef}
      placement={placement}
      menuStyle={styles.menu}
      gridItemCount={gridItemCount}
      returnFocusRef={returnFocusRef}
      anchorContentInset={anchorContentInset}
    >
      <MenuDropdownContent
        items={items}
        groups={groups}
        onClose={onClose}
        renderItem={renderItem}
        currentTheme={currentTheme}
        primaryActions={primaryActions}
        renderPrimaryAction={renderPrimaryAction}
      />
    </AnchoredDropdown>
  )
}

const styles = StyleSheet.create({
  menu: {
    borderRadius: MENU_CORNER_RADIUS,
    boxShadow: '0px 0px 8px rgba(0,0,0,0.25)',
    elevation: 101,
    minWidth: MENU_MIN_WIDTH,
    zIndex: 101,
  },
})

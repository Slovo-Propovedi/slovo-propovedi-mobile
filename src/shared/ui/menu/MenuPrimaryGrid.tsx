import { type ReactElement } from 'react'
import { StyleSheet, View } from 'react-native'
import { type ThemeColors } from '../theme/types'
import { MENU_GRID_GAP, MENU_MAX_PRIMARY_ACTIONS } from './menuConstants'
import { MENU_GRID_HORIZONTAL_PADDING } from './menuGeometry'
import { MenuPrimaryActionTile } from './MenuPrimaryActionTile'
import { type MenuPrimaryAction } from './menuTypes'

/**
 * Primary action grid at the top of the menu content (scrolls with the rows):
 * up to three equal-width tiles in one row, each optionally wrapped by the
 * consumer's render wrapper.
 * @param props - Actions, close callback, optional wrapper and active theme.
 * @param props.actions - Primary actions; extra entries past three are dropped.
 * @param props.isLast - Grid is the last rendered element (no rows below it).
 * @param props.onClose - Closes the menu after a tile action runs.
 * @param props.renderPrimaryAction - Wraps each rendered tile (e.g. Onboarding).
 * @param props.theme - Active theme colors.
 */
export const MenuPrimaryGrid = ({
  actions,
  isLast = false,
  onClose,
  renderPrimaryAction,
  theme,
}: {
  actions: ReadonlyArray<MenuPrimaryAction>
  isLast?: boolean
  onClose: () => void
  renderPrimaryAction?: (tile: ReactElement, action: MenuPrimaryAction) => ReactElement
  theme: ThemeColors
}) => (
  <View style={styles.grid} testID='menu-primary-grid'>
    {
      // Types cannot cap a ReadonlyArray; truncate at render.
      actions.slice(0, MENU_MAX_PRIMARY_ACTIONS).map((action, index) => {
        const tile = (
          <MenuPrimaryActionTile theme={theme} isLast={isLast} action={action} onClose={onClose} />
        )
        return (
          <View style={styles.cell} key={`${action.label}-${index}`}>
            {renderPrimaryAction ? renderPrimaryAction(tile, action) : tile}
          </View>
        )
      })
    }
  </View>
)

const styles = StyleSheet.create({
  cell: { flex: 1 },
  // Inset is the divider inset minus MENU_GRID_OUTSET, so the grid content
  // extends 4px past both divider ends; tiles add no horizontal inset.
  grid: {
    columnGap: MENU_GRID_GAP,
    flexDirection: 'row',
    flexShrink: 0,
    paddingHorizontal: MENU_GRID_HORIZONTAL_PADDING,
  },
})

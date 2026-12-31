import { Fragment, type ReactElement } from 'react'
import { StyleSheet, View } from 'react-native'
import { type ThemeColors } from '../theme/types'
import { MenuPrimaryActionTile } from './MenuPrimaryActionTile'
import { type MenuPrimaryAction } from './menuTypes'

// Types cannot cap a ReadonlyArray; the iOS-style grid shows at most 3 tiles.
const MAX_PRIMARY_ACTIONS = 3

/**
 * Pinned primary action grid at the top of the menu: up to three equal-width
 * tiles in one row, each optionally wrapped by the consumer's render wrapper.
 * @param props - Actions, close callback, optional wrapper and active theme.
 * @param props.actions - Primary actions; extra entries past three are dropped.
 * @param props.onClose - Closes the menu after a tile action runs.
 * @param props.renderPrimaryAction - Wraps each rendered tile (e.g. Onboarding).
 * @param props.theme - Active theme colors.
 */
export const MenuPrimaryGrid = ({
  actions,
  onClose,
  renderPrimaryAction,
  theme,
}: {
  actions: ReadonlyArray<MenuPrimaryAction>
  onClose: () => void
  renderPrimaryAction?: (tile: ReactElement, action: MenuPrimaryAction) => ReactElement
  theme: ThemeColors
}) => (
  <View style={styles.grid}>
    {actions.slice(0, MAX_PRIMARY_ACTIONS).map((action, index) => {
      const tile = <MenuPrimaryActionTile theme={theme} action={action} onClose={onClose} />
      return (
        <Fragment key={`${action.label}-${index}`}>
          {renderPrimaryAction ? renderPrimaryAction(tile, action) : tile}
        </Fragment>
      )
    })}
  </View>
)

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexShrink: 0 },
})

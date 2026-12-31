import { Fragment, type ReactElement } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import { type ThemeColors } from '../theme/types'
import { MenuDropdownItem } from './MenuDropdownItem'
import { MenuGroupDivider } from './MenuGroupDivider'
import { MenuPrimaryGrid } from './MenuPrimaryGrid'
import { type MenuDropdownModel, type MenuItem, type MenuPrimaryAction } from './menuTypes'

/**
 * Inner layout of one menu: pinned primary action grid, then scrollable groups
 * of rows separated by inset dividers. The flat `items` prop is prepended as
 * one group.
 * @param props - Theme, item groups, primary actions and row wrappers.
 * @param props.currentTheme - Active theme colors.
 * @param props.groups - Grouped item lists rendered after the flat items.
 * @param props.items - Flat legacy list, rendered as one leading group.
 * @param props.onClose - Closes the menu after a row or tile action runs.
 * @param props.primaryActions - Primary action tiles pinned above the groups.
 * @param props.renderItem - Wraps each rendered row.
 * @param props.renderPrimaryAction - Wraps each rendered primary tile.
 */
export const MenuDropdownContent = ({
  currentTheme,
  groups,
  items,
  onClose,
  primaryActions,
  renderItem,
  renderPrimaryAction,
}: MenuDropdownModel & {
  currentTheme: ThemeColors
  items?: ReadonlyArray<MenuItem>
  onClose: () => void
  renderItem?: (row: ReactElement, item: MenuItem) => ReactElement
  renderPrimaryAction?: (tile: ReactElement, action: MenuPrimaryAction) => ReactElement
}) => {
  const itemGroups = [...(items && items.length > 0 ? [items] : []), ...(groups ?? [])].filter(
    group => group.length > 0,
  )

  return (
    <>
      {primaryActions && primaryActions.length > 0 ? (
        <MenuPrimaryGrid
          onClose={onClose}
          theme={currentTheme}
          actions={primaryActions}
          renderPrimaryAction={renderPrimaryAction}
        />
      ) : null}
      <ScrollView style={styles.list}>
        {itemGroups.map((group, groupIndex) => (
          <Fragment key={`group-${groupIndex}`}>
            {groupIndex > 0 ? <MenuGroupDivider color={currentTheme.textMuted} /> : null}
            {group.map((item, index) => {
              const row = <MenuDropdownItem item={item} onClose={onClose} theme={currentTheme} />
              return (
                <Fragment key={`${item.text}-${index}`}>
                  {renderItem ? renderItem(row, item) : row}
                </Fragment>
              )
            })}
          </Fragment>
        ))}
      </ScrollView>
    </>
  )
}

const styles = StyleSheet.create({
  // The menu container is auto-height and only capped by maxHeight, so the
  // list keeps its content height and shrinks (flexShrink) at the cap; flex: 1
  // would collapse to zero in an indefinite-height column.
  list: { flexShrink: 1 },
})

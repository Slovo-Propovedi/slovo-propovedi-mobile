import { Fragment, type ReactElement } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { type ThemeColors } from '../theme/types'
import { MENU_CONTENT_INSET } from './menuConstants'
import { MenuDropdownItem } from './MenuDropdownItem'
import { MenuGroupDivider } from './MenuGroupDivider'
import { MenuPrimaryGrid } from './MenuPrimaryGrid'
import { type MenuDropdownModel, type MenuItem, type MenuPrimaryAction } from './menuTypes'

/**
 * Inner layout of one menu: pinned primary action grid, a hairline divider
 * below it when rows follow, then scrollable rows with an inset hairline
 * divider between every adjacent pair (section boundaries included, once).
 * The flat `items` prop is prepended to the grouped rows.
 * @param props - Theme, item groups, primary actions and row wrappers.
 * @param props.currentTheme - Active theme colors.
 * @param props.groups - Grouped item lists rendered after the flat items.
 * @param props.items - Flat legacy list, rendered before the grouped rows.
 * @param props.onClose - Closes the menu after a row or tile action runs.
 * @param props.primaryActions - Primary action tiles pinned above the rows.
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
  const rows: MenuItem[] = [...(items ?? [])]
  for (const group of groups ?? []) rows.push(...group)
  const hasGrid = (primaryActions?.length ?? 0) > 0
  const hasRows = rows.length > 0

  return (
    <View style={styles.content} testID='menu-dropdown-content'>
      {hasGrid && primaryActions ? (
        <View
          testID='menu-primary-grid-slot'
          style={[styles.gridSlot, !hasRows && styles.gridSlotLast]}
        >
          <MenuPrimaryGrid
            isLast={!hasRows}
            onClose={onClose}
            theme={currentTheme}
            actions={primaryActions}
            renderPrimaryAction={renderPrimaryAction}
          />
        </View>
      ) : null}
      {hasGrid && hasRows ? <MenuGroupDivider color={currentTheme.text} /> : null}
      {hasRows ? (
        <ScrollView
          style={styles.list}
          // Vertical edge inset lives INSIDE the scroll content: at the height
          // cap the edge inset scrolls with the rows, so the last item's focus
          // ring never sits on the scroll fold.
          contentContainerStyle={[!hasGrid && styles.scrollContentTop, styles.scrollContent]}
        >
          {rows.map((item, index) => {
            // User ref: the edge gap is the content inset alone — the first
            // rendered element (grid or first row) drops its top padding and
            // the last element drops its bottom padding; interior spacing stays.
            const row = (
              <MenuDropdownItem
                item={item}
                onClose={onClose}
                theme={currentTheme}
                isFirst={!hasGrid && index === 0}
                isLast={index === rows.length - 1}
              />
            )
            return (
              <Fragment key={`${item.text}-${index}`}>
                {index > 0 ? <MenuGroupDivider color={currentTheme.text} /> : null}
                {renderItem ? renderItem(row, item) : row}
              </Fragment>
            )
          })}
        </ScrollView>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  // The menu container is auto-height and only capped by maxHeight, so the
  // wrapper keeps its content height and shrinks (flexShrink) at the cap;
  // flex: 1 would collapse to zero in an indefinite-height column.
  content: { flexShrink: 1 },
  // Pinned grid is outside the scroll, so its edge gap stays on its slot:
  // 20 above it, and 20 below it only when no rows follow.
  gridSlot: { paddingTop: MENU_CONTENT_INSET },
  gridSlotLast: { paddingBottom: MENU_CONTENT_INSET },
  // The list shrinks inside the wrapper so the inner ScrollView can scroll at
  // the maxHeight cap.
  list: { flexShrink: 1 },
  // Edge gap inside the scroll content (bottom always; top only when no pinned
  // grid precedes the rows) — matches the divider inset (20).
  scrollContent: { paddingBottom: MENU_CONTENT_INSET },
  scrollContentTop: { paddingTop: MENU_CONTENT_INSET },
})

import { Fragment, type ReactElement } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { type ThemeColors } from '../theme/types'
import { MENU_CONTENT_INSET } from './menuConstants'
import { MenuDropdownItem } from './MenuDropdownItem'
import { MenuGroupDivider } from './MenuGroupDivider'
import { useMenuMorphSettled } from './menuMorphContext'
import { MenuPrimaryGrid } from './MenuPrimaryGrid'
import { useMenuScroll } from './menuScrollContext'
import { type MenuDropdownModel, type MenuItem, type MenuPrimaryAction } from './menuTypes'

/**
 * Inner layout of one menu: a single scroll container holding the primary
 * action grid, a hairline divider below it when rows follow, then the rows with
 * an inset hairline divider between every adjacent pair (section boundaries
 * included, once). The grid scrolls together with the rows; the vertical edge
 * inset (`MENU_CONTENT_INSET`) lives inside the scroll content and applies to
 * the whole content. The flat `items` prop is prepended to the grouped rows.
 * The scrollbar stays hidden until the enclosing surface has finished its
 * shape morph (it would otherwise paint inside the growing circle).
 * @param props - Theme, item groups, primary actions and row wrappers.
 * @param props.currentTheme - Active theme colors.
 * @param props.groups - Grouped item lists rendered after the flat items.
 * @param props.items - Flat legacy list, rendered before the grouped rows.
 * @param props.onClose - Closes the menu after a row or tile action runs.
 * @param props.primaryActions - Primary action tiles rendered above the rows.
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
  const hasContent = hasGrid || hasRows
  const scroll = useMenuScroll()
  const isMorphSettled = useMenuMorphSettled()

  return (
    <View style={styles.content} testID='menu-dropdown-content'>
      {hasContent ? (
        <ScrollView
          style={styles.list}
          onLayout={scroll?.handleLayout}
          onScroll={scroll?.handleScroll}
          // Vertical edge inset lives INSIDE the scroll content: at the height
          // cap the edge inset scrolls with the content, so the last item's
          // focus ring never sits on the scroll fold.
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={isMorphSettled}
          scrollEventThrottle={scroll ? 16 : undefined}
          onContentSizeChange={scroll?.handleContentSizeChange}
        >
          {hasGrid && primaryActions ? (
            <MenuPrimaryGrid
              isLast={!hasRows}
              onClose={onClose}
              theme={currentTheme}
              actions={primaryActions}
              renderPrimaryAction={renderPrimaryAction}
            />
          ) : null}
          {hasGrid && hasRows ? <MenuGroupDivider color={currentTheme.text} /> : null}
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
  // The list shrinks inside the wrapper so the inner ScrollView can scroll at
  // the maxHeight cap.
  list: { flexShrink: 1 },
  // Edge gap inside the scroll content for the whole content (grid included) —
  // matches the divider inset (20).
  scrollContent: { paddingBottom: MENU_CONTENT_INSET, paddingTop: MENU_CONTENT_INSET },
})

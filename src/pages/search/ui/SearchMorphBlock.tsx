import { type ReactElement } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { type useAnimatedStyle } from 'react-native-reanimated'
import { useFocusTarget } from 'shared/lib/list-navigation'
import { type SearchGroup } from '../lib/searchGroup'
import { type PillTabItem, PillTabs } from './PillTabs'
import { type SearchScope } from './searchScopeLabels'
import { SearchScopeTabs } from './SearchScopeTabs'
import { wrapSearchGroupHeader } from './searchTargets'

const GROUP_ITEMS: PillTabItem[] = [
  { key: 'sermons', label: 'Проповеди' },
  { key: 'playlists', label: 'Плейлисты' },
  { key: 'preachers', label: 'Проповедники' },
]

const wrapGroupPill = (item: PillTabItem, pill: ReactElement) =>
  item.key === 'sermons' ? wrapSearchGroupHeader(pill) : pill

/**
 * The single row under the page field that morphs between the scope select and
 * the results group select. Both rows stay mounted so either direction can
 * animate; the collapsed one is hidden from assistive tech and drops taps.
 * @param root0 - Morph block props.
 * @param root0.categoriesInset - Horizontal padding of the category row (wide).
 * @param root0.categoriesStyle - Animated reveal of the group select.
 * @param root0.group - Selected results group.
 * @param root0.isExpanded - Whether the submitted pose owns the slot.
 * @param root0.onChangeGroup - Group select handler.
 * @param root0.onChangeScope - Scope select handler.
 * @param root0.scope - Selected search scope.
 * @param root0.scopeStyle - Animated fold of the scope select.
 * @param root0.showScopeRow - Whether the below-field scope row is rendered.
 * @returns The stacked scope ⇄ group select slot.
 */
export const SearchMorphBlock = ({
  categoriesInset,
  categoriesStyle,
  group,
  isExpanded,
  onChangeGroup,
  onChangeScope,
  scope,
  scopeStyle,
  showScopeRow = true,
}: {
  categoriesInset?: number
  categoriesStyle: ReturnType<typeof useAnimatedStyle>
  group: SearchGroup
  isExpanded: boolean
  onChangeGroup: (key: string) => void
  onChangeScope: (key: string) => void
  scope: SearchScope
  scopeStyle: ReturnType<typeof useAnimatedStyle>
  showScopeRow?: boolean
}) => {
  const pageSearchTarget = useFocusTarget('pageSearch')
  const pageListTarget = useFocusTarget('pageList')

  return (
    <View>
      {showScopeRow ? (
        <Animated.View
          aria-hidden={isExpanded}
          testID='search-scope-block'
          style={[styles.scopeBlock, scopeStyle]}
          pointerEvents={isExpanded ? 'none' : 'auto'}
        >
          <SearchScopeTabs value={scope} onChange={onChangeScope} tabStopsActive={!isExpanded} />
        </Animated.View>
      ) : null}
      <Animated.View
        aria-hidden={!isExpanded}
        testID='search-group-tabs'
        style={[styles.groupTabs, categoriesStyle]}
        pointerEvents={isExpanded ? 'auto' : 'none'}
      >
        <PillTabs
          value={group}
          variant='results'
          items={GROUP_ITEMS}
          wrapItem={wrapGroupPill}
          onChange={onChangeGroup}
          tabStopsActive={isExpanded}
          nextFocusDown={pageListTarget}
          nextFocusUp={pageSearchTarget}
          registerFocusTarget={isExpanded}
          horizontalInset={categoriesInset}
        />
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  // Clipping keeps the not-yet-revealed group pills under the field during the
  // morph. The gap below them is animated with the reveal (resultsTransition).
  groupTabs: { overflow: 'hidden' },
  // The scope track folds inside its own row; clipping keeps the collapsed
  // select from painting over the field during the morph.
  scopeBlock: { overflow: 'hidden' },
})

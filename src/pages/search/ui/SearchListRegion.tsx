import { type ComponentProps, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type PreacherPressTarget } from 'shared/routing'
import { ListFocusContainer } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { SearchHintsRow } from './SearchHintsRow'
import { SearchListHintChip } from './SearchListHintChip'
import { type SearchScope } from './searchScopeLabels'
import { SearchSuggestionsBlock } from './SearchSuggestionsBlock'

/**
 * Unified search list region: the shared list-focus container wrapping the
 * in-flow suggestions and the page content, its measured viewport (focus ring
 * and hint chip anchor), the TV hint chip and the web floating hint chip.
 * @param props - Region props.
 * @param props.bindings - Container bindings of the unified list model.
 * @param props.children - Page content below the suggestions.
 * @param props.getRowFocus - Roving gate factory of the suggestion rows.
 * @param props.isListFocusWithin - Whether keyboard focus is inside the list.
 * @param props.listFocusModel - Focus model of the unified list.
 * @param props.listViewport - Measured list viewport.
 * @param props.onPreacherPress - Opens a tapped preacher hint by uuid.
 * @param props.query - Live query for the suggestions.
 * @param props.rowGutter - Horizontal gutter matching the results rows.
 * @param props.scope - Selected search scope.
 * @param props.showResults - Whether the results view is rendered.
 * @param props.showSuggestions - Whether the suggestions are expanded.
 */
export const SearchListRegion = ({
  bindings,
  children,
  getRowFocus,
  isListFocusWithin,
  listFocusModel,
  listViewport,
  onPreacherPress,
  query,
  rowGutter,
  scope,
  showResults,
  showSuggestions,
}: {
  bindings: ComponentProps<typeof ListFocusContainer>['bindings']
  children: ReactNode
  getRowFocus: (index: number) => ListFocusGate | undefined
  isListFocusWithin: boolean
  listFocusModel: ComponentProps<typeof SearchListHintChip>['model']
  listViewport: ComponentProps<typeof ListFocusContainer>['viewport']
  onPreacherPress: (target: PreacherPressTarget) => void
  query: string
  rowGutter?: number
  scope: SearchScope
  showResults: boolean
  showSuggestions: boolean
}) => (
  <ListFocusContainer bindings={bindings} viewport={listViewport} style={styles.listContainer}>
    <View style={styles.listRegion} testID='search-list-region'>
      <SearchSuggestionsBlock
        query={query}
        rowGutter={rowGutter}
        getRowFocus={getRowFocus}
        isVisible={showSuggestions}
        onPreacherPress={onPreacherPress}
      />
      {children}
    </View>
    <SearchListHintChip topInset={INDENTS.low} model={listFocusModel} />
    <SearchHintsRow
      query={query}
      scope={scope}
      showResults={showResults}
      showSuggestions={showSuggestions}
      isListFocusWithin={isListFocusWithin}
    />
  </ListFocusContainer>
)

const styles = StyleSheet.create({
  listContainer: { flex: 1 },
  listRegion: { flex: 1 },
})

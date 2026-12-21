import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { markPageHeader } from 'shared/lib/dom/pageHeader'
import { useFocusTarget } from 'shared/lib/list-navigation'
import { WIDE_TAB_ISLAND_HEIGHT } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { SearchPageFieldSlot } from './SearchPageFieldSlot'
import { type SearchScope } from './searchScopeLabels'
import { SearchScopeTabs } from './SearchScopeTabs'

export const SCOPE_PILL_MIN_WIDTH = 240

/**
 * The page-hosted search row: the glass field slot, plus — in the wide layout —
 * the scope select as a pill inline to its right. The compact row is unchanged:
 * the slot fills the whole row and the scope select lives under the field.
 * @param root0 - Component props.
 * @param root0.contextLabel - Scope name shown in the submitted display swap.
 * @param root0.isSubmitted - Whether the field shows the committed-query pose.
 * @param root0.onFocusChange - Reports focus transitions to the page owner.
 * @param root0.onSubmit - Keyboard search-key handler owned by the page.
 * @param root0.scopeControls - When set, renders the scope pills inline (wide).
 * @param root0.scopeControls.onChange - Scope selection handler.
 * @param root0.scopeControls.value - Selected search scope.
 * @returns The search field row.
 */
export const SearchPageField = ({
  contextLabel,
  isSubmitted = false,
  onFocusChange,
  onSubmit,
  scopeControls,
}: {
  contextLabel?: string
  isSubmitted?: boolean
  onFocusChange?: (isFocused: boolean) => void
  onSubmit?: () => void
  scopeControls?: {
    onChange: (key: string) => void
    value: SearchScope
  }
}) => {
  const isInline = scopeControls !== undefined
  const [fieldFocusTarget, setFieldFocusTarget] = useState<number | undefined>(undefined)
  const pageTabsTarget = useFocusTarget('pageTabs')

  return (
    <View style={styles.row} ref={markPageHeader} testID='search-field-row'>
      <SearchPageFieldSlot
        isInline={isInline}
        onSubmit={onSubmit}
        isSubmitted={isSubmitted}
        contextLabel={contextLabel}
        onFocusChange={onFocusChange}
        nextFocusDown={pageTabsTarget}
        fieldFocusTarget={fieldFocusTarget}
        onFieldFocusTargetChange={setFieldFocusTarget}
      />
      {scopeControls ? (
        <View style={styles.scopePill}>
          <SearchScopeTabs
            verticalInset={0}
            horizontalInset={0}
            value={scopeControls.value}
            nextFocusDown={pageTabsTarget}
            nextFocusLeft={fieldFocusTarget}
            onChange={scopeControls.onChange}
            trackHeight={WIDE_TAB_ISLAND_HEIGHT}
          />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: INDENTS.low,
  },
  scopePill: {
    // Apple Music ratio: the pill takes ~23% of the row, never below 240. The
    // field gap is tighter than the page gutter on purpose; the right edge
    // keeps the page gutter.
    marginLeft: INDENTS.medium,
    marginRight: INDENTS.high,
    minWidth: SCOPE_PILL_MIN_WIDTH,
    width: '23%',
  },
})

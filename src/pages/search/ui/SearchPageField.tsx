import { StyleSheet, View } from 'react-native'
import { INDENTS } from 'shared/ui/theme'
import { SearchPageFieldSlot } from './SearchPageFieldSlot'
import { type SearchScope } from './searchScopeLabels'
import { SearchScopeTabs } from './SearchScopeTabs'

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

  return (
    <View style={styles.row} testID='search-field-row'>
      <SearchPageFieldSlot
        isInline={isInline}
        onSubmit={onSubmit}
        isSubmitted={isSubmitted}
        contextLabel={contextLabel}
        onFocusChange={onFocusChange}
      />
      {scopeControls ? (
        <View style={styles.scopePill}>
          <SearchScopeTabs
            stretch={false}
            verticalInset={0}
            horizontalInset={0}
            value={scopeControls.value}
            onChange={scopeControls.onChange}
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
    marginLeft: INDENTS.middle,
    marginRight: INDENTS.high,
  },
})

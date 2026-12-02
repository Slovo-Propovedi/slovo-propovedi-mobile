import { UNAVAILABLE_TAB_MESSAGE, UNAVAILABLE_TAB_TITLE } from 'widgets/tab-bar/ui/useTabPress'
import { useFeatureFlag } from 'entities/feature-flags'
import { showInfo } from 'shared/model/info-dialog'
import { type PillTabItem, PillTabs } from './PillTabs'
import { SEARCH_SCOPE_LABELS, type SearchScope } from './searchScopeLabels'

export const SearchScopeTabs = ({
  horizontalInset,
  onChange,
  stretch = true,
  value,
  verticalInset,
}: {
  horizontalInset?: number
  onChange: (key: string) => void
  stretch?: boolean
  value: SearchScope
  verticalInset?: number
}) => {
  const isReadEnabled = useFeatureFlag('read')
  const items: PillTabItem[] = [
    { key: 'listen', label: SEARCH_SCOPE_LABELS.listen },
    { disabled: !isReadEnabled, key: 'read', label: SEARCH_SCOPE_LABELS.read },
  ]

  const handleDisabledPress = () => {
    showInfo(UNAVAILABLE_TAB_MESSAGE, UNAVAILABLE_TAB_TITLE)
  }

  return (
    <PillTabs
      items={items}
      value={value}
      stretch={stretch}
      onChange={onChange}
      verticalInset={verticalInset}
      horizontalInset={horizontalInset}
      onDisabledPress={handleDisabledPress}
    />
  )
}

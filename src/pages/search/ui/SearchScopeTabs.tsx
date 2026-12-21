import { UNAVAILABLE_TAB_MESSAGE, UNAVAILABLE_TAB_TITLE } from 'widgets/tab-bar/ui/useTabPress'
import { useFeatureFlag } from 'entities/feature-flags'
import { showInfo } from 'shared/model/info-dialog'
import { type PillTabItem, PillTabs } from './PillTabs'
import { SEARCH_SCOPE_LABELS, type SearchScope } from './searchScopeLabels'

export const SearchScopeTabs = ({
  horizontalInset,
  nextFocusDown,
  nextFocusLeft,
  nextFocusUp,
  onChange,
  tabStopsActive,
  trackHeight,
  value,
  verticalInset,
}: {
  horizontalInset?: number
  nextFocusDown?: number
  nextFocusLeft?: number
  nextFocusUp?: number
  onChange: (key: string) => void
  tabStopsActive?: boolean
  trackHeight?: number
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
      stretch
      items={items}
      value={value}
      onChange={onChange}
      trackHeight={trackHeight}
      nextFocusUp={nextFocusUp}
      nextFocusDown={nextFocusDown}
      nextFocusLeft={nextFocusLeft}
      verticalInset={verticalInset}
      tabStopsActive={tabStopsActive}
      horizontalInset={horizontalInset}
      onDisabledPress={handleDisabledPress}
    />
  )
}

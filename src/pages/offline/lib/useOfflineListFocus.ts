import { useRef } from 'react'
import { type FlatList } from 'react-native'
import { type OfflineSermonItem } from 'features/offline-sermons'
import { useTourScrollable } from 'features/onboarding'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { useListFocusRows } from 'shared/lib/list-focus-rows'
import { useThemedScrollThumbColor } from 'shared/lib/scrollbar-tint'
import { useListFocusViewportMeasurement } from 'shared/ui'

// Every offline row has three roving stops: the row, its favorite heart and its ⋯ menu.
const STOPS_PER_ROW = 3

/**
 * Web roving-list wiring of the offline list, merged with the onboarding tour
 * scrollable ref so the screen keeps its scroll registration.
 * @param itemCount - Number of sermons in the offline list.
 * @returns List-focus props, row gate factory, model, viewport and the merged list ref.
 */
export const useOfflineListFocus = (itemCount: number) => {
  const tourScrollableRef = useTourScrollable()
  const listRef = useRef<FlatList<OfflineSermonItem>>(null)
  const setListRef = useMergedRef(listRef, tourScrollableRef)
  useThemedScrollThumbColor(listRef)
  const { containerProps, getRowFocus, listFocusModel } = useListFocusRows({
    elementCount: itemCount * STOPS_PER_ROW,
    elementsPerRow: STOPS_PER_ROW,
    listRef,
  })
  const { onLayout: handleListLayout, viewport: listViewport } = useListFocusViewportMeasurement()

  return { containerProps, getRowFocus, handleListLayout, listFocusModel, listViewport, setListRef }
}

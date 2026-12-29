import { type Ref, useRef } from 'react'
import { type FlatList } from 'react-native'
import { type ListeningHistoryEntry } from 'entities/listening-history'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { useListFocusRows } from 'shared/lib/list-focus-rows'
import { useThemedScrollThumbColor } from 'shared/lib/scrollbar-tint'
import { useListFocusViewportMeasurement } from 'shared/ui'

// Every history row has three roving stops: the row, its favorite heart and its ⋯ menu.
const STOPS_PER_ROW = 3

/**
 * Web roving-list wiring of the history list, merged with the onboarding tour
 * scrollable ref so the screen keeps its scroll registration.
 * @param entryCount - Number of history entries in the list.
 * @param tourScrollableRef - Screen scroll ref registered for onboarding.
 * @returns List-focus props, row gate factory, model, viewport and the merged list ref.
 */
export const useHistoryListFocus = (entryCount: number, tourScrollableRef: Ref<unknown>) => {
  const listRef = useRef<FlatList<ListeningHistoryEntry>>(null)
  const setListRef = useMergedRef(listRef, tourScrollableRef)
  useThemedScrollThumbColor(listRef)
  const { containerProps, getRowFocus, listFocusModel } = useListFocusRows({
    elementCount: entryCount * STOPS_PER_ROW,
    elementsPerRow: STOPS_PER_ROW,
    listRef,
  })
  const { onLayout: handleListLayout, viewport: listViewport } = useListFocusViewportMeasurement()

  return { containerProps, getRowFocus, handleListLayout, listFocusModel, listViewport, setListRef }
}

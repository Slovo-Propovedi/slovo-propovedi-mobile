import { useIsFocused } from 'expo-router'
import { type RefObject } from 'react'
import { type FlatList } from 'react-native'
import { useListFocusRows, useListScrollEnabled } from 'shared/lib/list-focus-rows'
import { useDpadListFocusBack, useExitListOnBlur } from 'shared/lib/list-navigation'
import { useListFocusViewportMeasurement } from 'shared/ui'
import { type TracksListData } from './usePlaylistNavigationOptions'

// A row owns two roving stops: the row itself and its ⋯ menu button.
const ROVING_STOPS_PER_ROW = 2

// Focus wiring of the track list: roving stops, D-pad gate, Back exit and the
// measured list viewport the container ring and hint chip anchor to.
export const usePlaylistTrackListFocus = ({
  dataLength,
  listRef,
  onContainerFocus,
}: {
  dataLength: number
  listRef: RefObject<FlatList<TracksListData[number]> | null>
  onContainerFocus?: () => void
}) => {
  const { containerProps, getRowFocus, handleScrollToIndexFailed, isFocusGated, listFocusModel } =
    useListFocusRows({
      elementCount: dataLength * ROVING_STOPS_PER_ROW,
      elementsPerRow: ROVING_STOPS_PER_ROW,
      enableDpadGate: true,
      enableHeaderFocusEscape: true,
      listRef,
      onContainerFocus,
    })
  const isFocused = useIsFocused()
  useDpadListFocusBack(listFocusModel)
  useExitListOnBlur(listFocusModel, isFocused)
  const listScrollEnabled = useListScrollEnabled(listFocusModel)
  const { onLayout: handleListLayout, viewport: listViewport } = useListFocusViewportMeasurement()

  return {
    containerProps,
    getRowFocus,
    handleListLayout,
    handleScrollToIndexFailed,
    isFocusGated,
    listFocusModel,
    listScrollEnabled,
    listViewport,
  }
}

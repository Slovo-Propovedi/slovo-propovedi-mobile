import { useAtom } from '@reatom/npm-react'
import { useIsFocused } from 'expo-router'
import { type RefObject } from 'react'
import { type FlatList } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { useListFocusRows, useListScrollEnabled } from 'shared/lib/list-focus-rows'
import { useDpadListFocusBack, useExitListOnBlur } from 'shared/lib/list-navigation'
import { useThemedScrollThumbColor } from 'shared/lib/scrollbar-tint'
import { isTVPlatform } from 'shared/lib/tv'
import { useListFocusViewportMeasurement } from 'shared/ui'
import { type TracksListData } from './usePlaylistNavigationOptions'

// A row owns two roving stops: the row itself and its ⋯ menu button.
const ROVING_STOPS_PER_ROW = 2

// Focus wiring of the track list: roving stops, D-pad gate, Back exit and the
// measured list viewport the container ring and hint chip anchor to. Native
// platforms keep pre-gate defaults where the gate is off.
export const usePlaylistTrackListFocus = ({
  dataLength,
  headerBlockHeight = 0,
  listRef,
  onContainerFocus,
}: {
  dataLength: number
  headerBlockHeight?: number
  listRef: RefObject<FlatList<TracksListData[number]> | null>
  onContainerFocus?: () => void
}) => {
  useThemedScrollThumbColor(listRef)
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
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)
  useDpadListFocusBack(listFocusModel)
  useExitListOnBlur(listFocusModel, isFocused)
  const listScrollEnabled = useListScrollEnabled(listFocusModel)
  // On TV the list scrolls its hero header off on focus, so the residual
  // title+description block above the rows is measured by the header itself
  // and trimmed from the viewport; other platforms keep the raw viewport.
  const topInset =
    isTVPlatform() && Number.isFinite(headerBlockHeight) ? Math.max(headerBlockHeight, 0) : 0
  const { onLayout: handleListLayout, viewport: listViewport } =
    useListFocusViewportMeasurement(topInset)

  return {
    containerProps,
    getRowFocus,
    handleListLayout,
    handleScrollToIndexFailed,
    isFocusGated,
    isPlayerExpanded,
    listFocusModel,
    listScrollEnabled,
    listViewport,
  }
}

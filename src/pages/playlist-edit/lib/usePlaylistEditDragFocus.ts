import { useAtom } from '@reatom/npm-react'
import { useIsFocused } from 'expo-router'
import { useCallback, useRef } from 'react'
import { useIsKeyboardFocus } from 'shared/lib/focus-visibility'
import { type ListFocusScrollHandle, useListFocusRows } from 'shared/lib/list-focus-rows'
import { useDpadListFocusBack, useExitListOnBlur } from 'shared/lib/list-navigation'
import { useThemedScrollThumbColor } from 'shared/lib/scrollbar-tint'
import { useListFocusViewportMeasurement } from 'shared/ui'

// Row, delete action and drag handle are the three roving stops of one row.
export const PLAYLIST_EDIT_STOPS_PER_ROW = 3
export const PLAYLIST_EDIT_DELETE_STOP = 1
export const PLAYLIST_EDIT_HANDLE_STOP = 2

/**
 * Roving-list wiring of the playlist-edit drag list: row ↔ delete ↔ drag
 * handle stops, web arrow roving and the Android D-pad entry gate.
 * @param rowCount - Number of sermon rows currently rendered.
 * @returns List-focus bindings, row gate factory and measured list viewport.
 */
export const usePlaylistEditDragFocus = (rowCount: number) => {
  const listRef = useRef<ListFocusScrollHandle | null>(null)
  useThemedScrollThumbColor(listRef)
  const { containerProps, getRowFocus, handleScrollToIndexFailed, listFocusModel } =
    useListFocusRows({
      elementCount: rowCount * PLAYLIST_EDIT_STOPS_PER_ROW,
      elementsPerRow: PLAYLIST_EDIT_STOPS_PER_ROW,
      enableDpadGate: true,
      enableHeaderFocusEscape: true,
      listRef,
    })
  const isScreenFocused = useIsFocused()
  const [focusedIndex] = useAtom(listFocusModel.focusedIndexAtom)
  const [isEntered] = useAtom(listFocusModel.enteredAtom)
  useDpadListFocusBack(listFocusModel)
  useExitListOnBlur(listFocusModel, isScreenFocused)
  const isKeyboardFocus = useIsKeyboardFocus()
  const { onLayout: handleListLayout, viewport: listViewport } = useListFocusViewportMeasurement()
  const setListRef = useCallback((node: ListFocusScrollHandle | null) => {
    listRef.current = node
  }, [])

  return {
    containerProps,
    focusedIndex,
    focusKey: `${isEntered ? '1' : '0'}:${focusedIndex}:${isKeyboardFocus ? '1' : '0'}`,
    getRowFocus,
    handleListLayout,
    handleScrollToIndexFailed,
    isEntered,
    listFocusModel,
    listRef,
    listViewport,
    setListRef,
  }
}

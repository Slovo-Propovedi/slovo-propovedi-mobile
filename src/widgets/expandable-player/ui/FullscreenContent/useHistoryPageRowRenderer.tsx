import { useCallback } from 'react'
import { type ListRenderItemInfo } from 'react-native'
import { type ListeningHistoryEntry } from 'entities/listening-history'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type HistoryPageRow } from './buildHistoryPageRow'
import { PlaylistInlineRow } from './PlaylistInlineRow'

export interface HistoryListRow {
  entry: ListeningHistoryEntry
  row: HistoryPageRow
}

/**
 * Row renderer of the player history page: reuses the queue row wired to the
 * cache tick, roving focus gate and the play-from-history press.
 * @param params - Row bindings shared by every history row.
 * @param params.cacheTrigger - Cache-update tick each row reacts to.
 * @param params.getRowFocus - Keyboard/D-pad focus gate of a row.
 * @param params.onPress - Plays the tapped history entry.
 */
export const useHistoryPageRowRenderer = ({
  cacheTrigger,
  getRowFocus,
  onPress,
}: {
  cacheTrigger: number
  getRowFocus: (rowIndex: number) => ListFocusGate | undefined
  onPress: (entry: ListeningHistoryEntry) => void
}) =>
  useCallback(
    ({ index, item }: ListRenderItemInfo<HistoryListRow>) => (
      <PlaylistInlineRow
        index={index}
        item={item.row.item}
        cover={item.row.cover}
        cacheTrigger={cacheTrigger}
        listFocus={getRowFocus(index)}
        onPress={() => onPress(item.entry)}
      />
    ),
    [cacheTrigger, getRowFocus, onPress],
  )

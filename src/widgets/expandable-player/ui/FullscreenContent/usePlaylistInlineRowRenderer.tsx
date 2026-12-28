import { useCallback } from 'react'
import { type ListRenderItemInfo, type ViewStyle } from 'react-native'
import { type AnimatedStyle } from 'react-native-reanimated'
import { usePlayNewSermon } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type SermonShape } from 'shared/model'
import { type MenuItem } from 'shared/ui/menu'
import { PlaylistInlineRow } from './PlaylistInlineRow'
import { QUEUE_HEADER_ITEMS, type QueueItem } from './playlistQueueData'
import { QueueRowCascade } from './QueueRowCascade'

/**
 * Row renderer of the inline continuation queue: renders the sticky
 * continuation header cell for the leading header item, and binds every
 * continuation row to the cache state, its context menu, its keyboard focus
 * gate and the queue's shared enter pose. Playing a row keeps the list open.
 * Kept as a hook so the list component stays within the 130-line cap without
 * losing its logical layout.
 * @param params - Row bindings shared by every queue row.
 * @param params.buildMenuActions - Per-row context-menu builder.
 * @param params.cacheTrigger - Cache-update tick each row reacts to.
 * @param params.enterStyle - Morph enter pose shared by the whole queue.
 * @param params.getRowFocus - Keyboard focus gate of a row (web; inert on native).
 * @param params.isCascadeOpen - Whether rows fade in one by one on this cold open.
 * @param params.isQueueActive - Whether the queue surface is open/in flight.
 * @param params.playlist - Queue supplying the playlist context on press.
 * @param params.stickyHeader - Prebuilt sticky continuation header cell.
 */
export const usePlaylistInlineRowRenderer = ({
  buildMenuActions,
  cacheTrigger,
  enterStyle,
  getRowFocus,
  isCascadeOpen,
  isQueueActive = true,
  playlist,
  stickyHeader,
}: {
  buildMenuActions: (itemId: string) => MenuItem[] | undefined
  cacheTrigger: number
  enterStyle?: AnimatedStyle<ViewStyle>
  getRowFocus: (rowIndex: number) => ListFocusGate | undefined
  isCascadeOpen: boolean
  isQueueActive?: boolean
  playlist: PlaylistData
  stickyHeader: React.ReactElement
}) => {
  const playNewSermon = usePlayNewSermon()

  const handlePress = useCallback(
    (sermon: SermonShape) => {
      if (!sermon.audioUrl) return
      void playNewSermon({ playlist, sermon })
    },
    [playlist, playNewSermon],
  )

  return useCallback(
    ({ index, item }: ListRenderItemInfo<QueueItem>) => {
      if (item.kind === 'header') return stickyHeader

      const rowIndex = index - QUEUE_HEADER_ITEMS
      const row = (
        <PlaylistInlineRow
          index={rowIndex}
          item={item.track}
          cover={playlist.cover}
          enterStyle={enterStyle}
          cacheTrigger={cacheTrigger}
          listFocus={getRowFocus(rowIndex)}
          menuActions={buildMenuActions(item.track.id)}
          onPress={() => handlePress(item.track.sermon)}
        />
      )

      return isCascadeOpen ? (
        <QueueRowCascade index={rowIndex} isActive={isQueueActive}>
          {row}
        </QueueRowCascade>
      ) : (
        row
      )
    },
    [
      buildMenuActions,
      cacheTrigger,
      enterStyle,
      getRowFocus,
      handlePress,
      isCascadeOpen,
      isQueueActive,
      playlist.cover,
      stickyHeader,
    ],
  )
}

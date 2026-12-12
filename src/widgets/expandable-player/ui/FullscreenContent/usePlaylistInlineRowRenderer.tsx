import { useCallback } from 'react'
import { type ListRenderItemInfo, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { usePlayNewSermon } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type MenuItem } from 'shared/ui/menu'
import { PlaylistInlineRow } from './PlaylistInlineRow'
import { QUEUE_HEADER_ITEMS, type QueueItem } from './playlistQueueData'

/**
 * Row renderer of the inline queue: renders the sticky playlist header cell for
 * the leading header item, and binds every track row to the current track, the
 * cache state, its context menu, the queue's shared enter pose and the live list
 * offset that drives the top-edge row fade. Playing a row keeps the list open.
 * Kept as a hook so the list component stays within the 130-line cap without
 * losing its logical layout.
 * @param params - Row bindings shared by every queue row.
 * @param params.buildMenuActions - Per-row context-menu builder.
 * @param params.cacheTrigger - Cache-update tick each row reacts to.
 * @param params.currentAudioId - Current sermon id for the now-playing row.
 * @param params.enterStyle - Morph enter pose shared by the whole queue.
 * @param params.isAudioPlaying - Whether the player is actually playing.
 * @param params.playlist - Queue rendered as rows.
 * @param params.scrollY - Live list offset for the top-edge row fade.
 * @param params.stickyHeader - Prebuilt sticky playlist header cell.
 */
export const usePlaylistInlineRowRenderer = ({
  buildMenuActions,
  cacheTrigger,
  currentAudioId,
  enterStyle,
  isAudioPlaying,
  playlist,
  scrollY,
  stickyHeader,
}: {
  buildMenuActions: (itemId: string) => MenuItem[] | undefined
  cacheTrigger: number
  currentAudioId?: string
  enterStyle?: AnimatedStyle<ViewStyle>
  isAudioPlaying: boolean
  playlist: PlaylistData
  scrollY: SharedValue<number>
  stickyHeader: React.ReactElement
}) => {
  const playNewSermon = usePlayNewSermon()

  const handlePress = useCallback(
    (index: number) => {
      const sermon = playlist.sermons[index]
      if (!sermon?.audioUrl) return
      void playNewSermon({ playlist, sermon })
    },
    [playlist, playNewSermon],
  )

  return useCallback(
    ({ index, item }: ListRenderItemInfo<QueueItem>) => {
      if (item.kind === 'header') return stickyHeader

      return (
        <PlaylistInlineRow
          item={item.track}
          scrollY={scrollY}
          onPress={handlePress}
          cover={playlist.cover}
          enterStyle={enterStyle}
          cacheTrigger={cacheTrigger}
          currentAudioId={currentAudioId}
          isAudioPlaying={isAudioPlaying}
          index={index - QUEUE_HEADER_ITEMS}
          menuActions={buildMenuActions(item.track.id)}
        />
      )
    },
    [
      buildMenuActions,
      cacheTrigger,
      currentAudioId,
      enterStyle,
      handlePress,
      isAudioPlaying,
      playlist.cover,
      scrollY,
      stickyHeader,
    ],
  )
}

import { useCallback } from 'react'
import { type ListRenderItemInfo } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { usePlayNewSermon } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type MenuItem } from 'shared/ui/menu'
import { type TrackListItemData } from '../PlaylistBottomSheet/buildPlaylistTrackRows'
import { PlaylistInlineRow } from './PlaylistInlineRow'

/**
 * Row renderer of the inline queue: binds every row to the current track, the
 * cache state, its context menu and the fade geometry (the list offset plus the
 * measured viewport shared by all rows), and plays the pressed sermon while
 * keeping the list open. Kept as a hook so the list component stays within the
 * 130-line cap without losing its logical layout.
 * @param params - Row bindings shared by every queue row.
 * @param params.buildMenuActions - Per-row context-menu builder.
 * @param params.cacheTrigger - Cache-update tick each row reacts to.
 * @param params.currentAudioId - Current sermon id for the now-playing row.
 * @param params.isAudioPlaying - Whether the player is actually playing.
 * @param params.playlist - Queue rendered as rows.
 * @param params.scrollY - Live list offset driving the row fade.
 * @param params.viewportHeight - Measured height of the visible list frame.
 */
export const usePlaylistInlineRowRenderer = ({
  buildMenuActions,
  cacheTrigger,
  currentAudioId,
  isAudioPlaying,
  playlist,
  scrollY,
  viewportHeight,
}: {
  buildMenuActions: (itemId: string) => MenuItem[] | undefined
  cacheTrigger: number
  currentAudioId?: string
  isAudioPlaying: boolean
  playlist: PlaylistData
  scrollY: SharedValue<number>
  viewportHeight: SharedValue<number>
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
    ({ index, item }: ListRenderItemInfo<TrackListItemData>) => (
      <PlaylistInlineRow
        item={item}
        index={index}
        scrollY={scrollY}
        onPress={handlePress}
        cover={playlist.cover}
        cacheTrigger={cacheTrigger}
        currentAudioId={currentAudioId}
        isAudioPlaying={isAudioPlaying}
        viewportHeight={viewportHeight}
        menuActions={buildMenuActions(item.id)}
      />
    ),
    [
      buildMenuActions,
      cacheTrigger,
      currentAudioId,
      handlePress,
      isAudioPlaying,
      playlist.cover,
      scrollY,
      viewportHeight,
    ],
  )
}

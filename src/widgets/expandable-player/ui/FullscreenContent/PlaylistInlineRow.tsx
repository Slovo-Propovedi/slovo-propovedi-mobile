import { memo } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { type MenuItem } from 'shared/ui/menu'
import { type TrackListItemData } from '../PlaylistBottomSheet/buildPlaylistTrackRows'
import { PlaylistSheetRow } from '../PlaylistBottomSheet/PlaylistSheetRow'

// The fullscreen player paints on the artwork-derived dark backdrop; the row's
// palette variant takes its text from this explicit color, never the app theme.
const PLAYER_TEXT_COLOR = '#fff'

/**
 * One queue row of the inline fullscreen list: the sheet row bound to the
 * current track, cache state and per-row menu, painted for the player backdrop.
 * @param root0 - Row props.
 * @param root0.cacheTrigger - Cache-update tick the row's cache state reacts to.
 * @param root0.cover - Playlist cover supplying the row artwork aspect ratio.
 * @param root0.currentAudioId - Current sermon id for the now-playing row.
 * @param root0.index - Row index in the queue.
 * @param root0.isAudioPlaying - Whether the player is actually playing.
 * @param root0.item - Row data built from the queue.
 * @param root0.menuActions - Per-row context-menu actions.
 * @param root0.onPress - Plays the row's sermon (the list stays open).
 */
export const PlaylistInlineRow = memo(
  ({
    cacheTrigger,
    cover,
    currentAudioId,
    index,
    isAudioPlaying,
    item,
    menuActions,
    onPress,
  }: {
    cacheTrigger: number
    cover: PlaylistData['cover']
    currentAudioId?: string
    index: number
    isAudioPlaying: boolean
    item: TrackListItemData
    menuActions?: MenuItem[]
    onPress: (index: number) => void
  }) => (
    <PlaylistSheetRow
      id={item.id}
      index={index}
      onPress={onPress}
      title={item.title}
      variant='playlist'
      audioUrl={item.url}
      sermon={item.sermon}
      artwork={item.artwork}
      blurhash={item.blurhash}
      subtitle={item.subtitle}
      menuActions={menuActions}
      cacheTrigger={cacheTrigger}
      textColor={PLAYER_TEXT_COLOR}
      imageWidth={cover?.imageWidth}
      imageHeight={cover?.imageHeight}
      isPlaying={currentAudioId === item.id}
      isAudioPlaying={currentAudioId === item.id && isAudioPlaying}
    />
  ),
)

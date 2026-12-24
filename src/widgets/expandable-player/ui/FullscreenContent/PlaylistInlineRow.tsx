import { memo } from 'react'
import { type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type MenuItem } from 'shared/ui/menu'
import { type TrackListItemData } from '../PlaylistBottomSheet/buildPlaylistTrackRows'
import { PlaylistSheetRow } from '../PlaylistBottomSheet/PlaylistSheetRow'
import { playlistInlineRowStyle } from './PlaylistInlineView.styles'

// The fullscreen player paints on the artwork-derived dark backdrop; the row's
// palette variant takes its text from this explicit color, never the app theme.
const PLAYER_TEXT_COLOR = '#fff'

/**
 * One queue row of the inline fullscreen list: the sheet row bound to the
 * current track, cache state and per-row menu, painted for the player backdrop.
 * It is plain scroll content — the native list owns its position, carrying only
 * the queue's morph enter pose. No opacity animation of its own: the pinned
 * band's opaque backdrop copy hard-clips rows that pass under the header.
 * @param root0 - Row props.
 * @param root0.cacheTrigger - Cache-update tick the row's cache state reacts to.
 * @param root0.cover - Playlist cover supplying the row artwork aspect ratio.
 * @param root0.currentAudioId - Current sermon id for the now-playing row.
 * @param root0.enterStyle - Queue morph enter pose.
 * @param root0.index - Row index in the playlist; also the press target.
 * @param root0.isAudioPlaying - Whether the player is actually playing.
 * @param root0.item - Row data built from the queue.
 * @param root0.listFocus - Opt-in keyboard focus gate (web) of the row.
 * @param root0.menuActions - Per-row context-menu actions.
 * @param root0.onPress - Plays the row's sermon (the list stays open).
 */
export const PlaylistInlineRow = memo(
  ({
    cacheTrigger,
    cover,
    currentAudioId,
    enterStyle,
    index,
    isAudioPlaying,
    item,
    listFocus,
    menuActions,
    onPress,
  }: {
    cacheTrigger: number
    cover: PlaylistData['cover']
    currentAudioId?: string
    enterStyle?: AnimatedStyle<ViewStyle>
    index: number
    isAudioPlaying: boolean
    item: TrackListItemData
    listFocus?: ListFocusGate
    menuActions?: MenuItem[]
    onPress: (index: number) => void
  }) => (
    <Animated.View style={enterStyle}>
      <PlaylistSheetRow
        id={item.id}
        index={index}
        rowGutter={0}
        onPress={onPress}
        title={item.title}
        variant='playlist'
        audioUrl={item.url}
        sermon={item.sermon}
        listFocus={listFocus}
        artwork={item.artwork}
        blurhash={item.blurhash}
        subtitle={item.subtitle}
        menuActions={menuActions}
        cacheTrigger={cacheTrigger}
        textColor={PLAYER_TEXT_COLOR}
        imageWidth={cover?.imageWidth}
        style={playlistInlineRowStyle}
        imageHeight={cover?.imageHeight}
        isPlaying={currentAudioId === item.id}
        isAudioPlaying={currentAudioId === item.id && isAudioPlaying}
      />
    </Animated.View>
  ),
)

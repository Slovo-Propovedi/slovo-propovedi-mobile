import { type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { PlaylistInlineView } from './PlaylistInlineView'
import { type FullscreenHandlers } from './useFullscreenHandlers'

/**
 * Switches the fullscreen middle area between the centered artwork (cover mode)
 * and the inline queue (list mode). The bottom transport block is a sibling in
 * FullscreenBody and does not change shape between modes.
 * @param root0 - Area props.
 * @param root0.audio - Current sermon.
 * @param root0.blurhash - Artwork BlurHash for the cover.
 * @param root0.coverStyle - Staged collapse opacity of the cover group.
 * @param root0.handlers - Fullscreen handlers/state bundle.
 * @param root0.insets - Applied safe-area insets.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.playlist - Queue of the current context.
 * @param root0.playlistMenuComponent - Injected playlist header menu.
 * @param root0.scrollY - Shared inline-list offset driving the compact-row hide.
 * @param root0.styles - Fullscreen player styles.
 */
export const FullscreenMainArea = ({
  audio,
  blurhash,
  coverStyle,
  handlers,
  insets,
  onAddToPlaylist,
  playlist,
  playlistMenuComponent,
  scrollY,
  styles,
}: {
  audio: AudioPlayerData
  blurhash: null | string | undefined
  coverStyle?: AnimatedStyle<ViewStyle>
  handlers: FullscreenHandlers
  insets: { left: number; right: number; top: number }
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  playlist: PlaylistData
  playlistMenuComponent?: PlaylistMenuSlot
  scrollY: SharedValue<number>
  styles: ReturnType<typeof createStyles>
}) => {
  if (handlers.showPlaylist)
    return (
      <PlaylistInlineView
        audio={audio}
        insets={insets}
        styles={styles}
        scrollY={scrollY}
        playlist={playlist}
        coverStyle={coverStyle}
        onAddToPlaylist={onAddToPlaylist}
        playlistMenuComponent={playlistMenuComponent}
      />
    )

  return (
    <PlayerMiddleArea
      audio={audio}
      styles={styles}
      insets={insets}
      blurhash={blurhash}
      artworkStyle={coverStyle}
      tapSeek={handlers.tapSeek}
      stopSeek={handlers.stopSeek}
      startSeek={handlers.startSeek}
      showDetails={handlers.showDetails}
      onTogglePlay={handlers.handleTogglePlay}
      onCloseDetails={() => handlers.setShowDetails(false)}
    />
  )
}

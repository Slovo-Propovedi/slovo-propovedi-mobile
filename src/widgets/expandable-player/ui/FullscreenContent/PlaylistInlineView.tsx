import { memo } from 'react'
import { View, type ViewStyle } from 'react-native'
import { type AnimatedStyle } from 'react-native-reanimated'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { type createStyles } from '../ExpandablePlayer/styles'
import { type PlaylistMenuSlot } from '../PlaylistBottomSheet/PlaylistBottomSheet'
import { CompactPlaylistCoverRow } from './CompactPlaylistCoverRow'
import { headerControlTop } from './expandedControlsStyles'
import { PlaylistInlineHeader } from './PlaylistInlineHeader'
import { PlaylistInlineList } from './PlaylistInlineList'
import { playlistInlineStyles } from './PlaylistInlineView.styles'
import { PlaylistModeRow } from './PlaylistModeRow'

/**
 * Full list-mode surface of the fullscreen player: compact cover row, mode row,
 * playlist header and the borderless queue. The bottom transport block stays in
 * PlayerControlsSection, pinned below this flexing area.
 * @param root0 - View props.
 * @param root0.audio - Current sermon.
 * @param root0.coverStyle - Staged collapse opacity of the cover group.
 * @param root0.insets - Applied safe-area insets.
 * @param root0.isCached - Whether the current sermon is cached offline.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.onClosePlaylist - Returns to the cover view.
 * @param root0.onOpenSoundSettings - Opens the sound-settings sheet.
 * @param root0.onShowDetails - Opens the «Подробнее» overlay.
 * @param root0.onToggleCache - Downloads/removes the current sermon.
 * @param root0.playlist - Queue rendered inline.
 * @param root0.playlistMenuComponent - Injected playlist header menu.
 * @param root0.setShowMenu - Toggles the song-menu popover.
 * @param root0.showMenu - Whether the song-menu popover is open.
 * @param root0.styles - Fullscreen player styles.
 * @param root0.visualState - Cache visual state of the current track.
 */
export const PlaylistInlineView = memo(
  ({
    audio,
    coverStyle,
    insets,
    isCached,
    onAddToPlaylist,
    onClosePlaylist,
    onOpenSoundSettings,
    onShowDetails,
    onToggleCache,
    playlist,
    playlistMenuComponent,
    setShowMenu,
    showMenu,
    styles,
    visualState,
  }: {
    audio: AudioPlayerData
    coverStyle?: AnimatedStyle<ViewStyle>
    insets: { left: number; right: number; top: number }
    isCached: boolean
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    onClosePlaylist: () => void
    onOpenSoundSettings: () => void
    onShowDetails: () => void
    onToggleCache: () => void
    playlist: PlaylistData
    playlistMenuComponent?: PlaylistMenuSlot
    setShowMenu: (show: boolean) => void
    showMenu: boolean
    styles: ReturnType<typeof createStyles>
    visualState: TrackCacheVisualState
  }) => (
    <View
      style={[
        playlistInlineStyles.container,
        {
          paddingLeft: INDENTS.medium + insets.left,
          paddingRight: INDENTS.medium + insets.right,
          // Clear the top-corner chrome (close/help/stop-all) instead of
          // sliding the compact row under it.
          paddingTop: headerControlTop(insets.top) + MIN_TOUCH_TARGET + INDENTS.low,
        },
      ]}
    >
      <CompactPlaylistCoverRow
        audio={audio}
        styles={styles}
        isCached={isCached}
        playlist={playlist}
        showMenu={showMenu}
        coverStyle={coverStyle}
        setShowMenu={setShowMenu}
        visualState={visualState}
        onShowDetails={onShowDetails}
        onToggleCache={onToggleCache}
        onAddToPlaylist={onAddToPlaylist}
        onOpenSoundSettings={onOpenSoundSettings}
        blurhash={resolveArtworkBlurhash(audio, playlist)}
      />
      <PlaylistModeRow styles={styles} onClosePlaylist={onClosePlaylist} />
      <PlaylistInlineHeader playlist={playlist} playlistMenuComponent={playlistMenuComponent} />
      <PlaylistInlineList
        playlist={playlist}
        currentAudioId={audio.id}
        onAddToPlaylist={onAddToPlaylist}
      />
    </View>
  ),
)

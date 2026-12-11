import { memo, useEffect, useState } from 'react'
import { View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { usePlaylistTopBlockHide } from '../../model/usePlaylistTopBlockHide'
import { type createStyles } from '../ExpandablePlayer/styles'
import { type PlaylistMenuSlot } from '../PlaylistBottomSheet/PlaylistBottomSheet'
import { CompactPlaylistCoverRow } from './CompactPlaylistCoverRow'
import { PlaylistInlineHeader } from './PlaylistInlineHeader'
import { PlaylistInlineList } from './PlaylistInlineList'
import { playlistInlineHeaderBlock, playlistInlineStyles } from './PlaylistInlineView.styles'
import { PlaylistModeRow } from './PlaylistModeRow'

/**
 * Full list-mode surface of the fullscreen player: compact cover row, mode row,
 * playlist header and the borderless queue. The top block is an absolute
 * overlay above the full-height list and fades away as the queue scrolls; the
 * bottom transport block stays in PlayerControlsSection, pinned below this
 * flexing area.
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
 * @param root0.scrollY - Shared list offset driving the top-block hide.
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
    scrollY,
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
    scrollY: SharedValue<number>
    setShowMenu: (show: boolean) => void
    showMenu: boolean
    styles: ReturnType<typeof createStyles>
    visualState: TrackCacheVisualState
  }) => {
    const [headerBlockHeight, setHeaderBlockHeight] = useState(0)
    const blockHide = usePlaylistTopBlockHide(scrollY, true)

    // The shared value lives above the list (the header chrome fades too);
    // return it to the top when the queue closes so the next open starts visible.
    useEffect(
      () => () => {
        scrollY.value = 0
      },
      [scrollY],
    )

    return (
      <View style={playlistInlineStyles.container}>
        <PlaylistInlineList
          insets={insets}
          scrollY={scrollY}
          playlist={playlist}
          currentAudioId={audio.id}
          onAddToPlaylist={onAddToPlaylist}
          headerBlockHeight={headerBlockHeight}
        />
        <Animated.View
          pointerEvents={blockHide.isHidden ? 'none' : 'box-none'}
          style={[playlistInlineHeaderBlock(insets), blockHide.style]}
          onLayout={event => setHeaderBlockHeight(event.nativeEvent.layout.height)}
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
        </Animated.View>
      </View>
    )
  },
)

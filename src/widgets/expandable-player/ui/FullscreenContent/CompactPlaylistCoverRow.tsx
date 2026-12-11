import { memo } from 'react'
import { Text, View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { CoverImage, MovingText } from 'shared/ui'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerFavoriteButtons } from './PlayerFavoriteButtons'
import { PlayerMenuAnchor } from './PlayerMenuAnchor'
import { playlistInlineStyles } from './PlaylistInlineView.styles'

const MENU_TARGET_ID = 'player-fullscreen.menu'

/**
 * Compact header of the inline queue: the artwork square shrinks to a row-sized
 * cover next to the track title/subtitle, while the favorite cluster and the ⋮
 * song menu anchor move up from the bottom actions row. Memoized so the
 * fullscreen content's per-tick re-renders never reach it.
 * @param root0 - Row props.
 * @param root0.audio - Current sermon backing the cover, title and favorite state.
 * @param root0.blurhash - Cover BlurHash while the artwork decodes.
 * @param root0.coverStyle - Staged collapse opacity shared with the artwork group.
 * @param root0.isCached - Whether the current sermon is cached offline.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.onOpenSoundSettings - Opens the sound-settings sheet.
 * @param root0.onShowDetails - Opens the «Подробнее» overlay.
 * @param root0.onToggleCache - Downloads/removes the current sermon.
 * @param root0.playlist - Queue supplying the playlist-context subtitle.
 * @param root0.setShowMenu - Toggles the song-menu popover.
 * @param root0.showMenu - Whether the song-menu popover is open.
 * @param root0.styles - Fullscreen player styles (menu button/icon reuse).
 * @param root0.visualState - Cache visual state of the current track.
 */
export const CompactPlaylistCoverRow = memo(
  ({
    audio,
    blurhash,
    coverStyle,
    isCached,
    onAddToPlaylist,
    onOpenSoundSettings,
    onShowDetails,
    onToggleCache,
    playlist,
    setShowMenu,
    showMenu,
    styles,
    visualState,
  }: {
    audio: AudioPlayerData
    blurhash?: null | string
    coverStyle?: AnimatedStyle<ViewStyle>
    isCached: boolean
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    onOpenSoundSettings: () => void
    onShowDetails: () => void
    onToggleCache: () => void
    playlist: PlaylistData
    setShowMenu: (show: boolean) => void
    showMenu: boolean
    styles: ReturnType<typeof createStyles>
    visualState: TrackCacheVisualState
  }) => (
    <Animated.View style={[playlistInlineStyles.compactRow, coverStyle]}>
      <CoverImage
        eager
        transition={0}
        uri={audio.artwork}
        blurhash={blurhash}
        allowDownscaling={false}
        style={playlistInlineStyles.compactArtwork}
      />
      <View style={playlistInlineStyles.compactTextContainer}>
        <MovingText autoStart text={audio.title || ''} style={playlistInlineStyles.compactTitle} />
        <Text style={playlistInlineStyles.compactSubtitle}>
          {getPlayerSubtitle(audio, playlist)}
        </Text>
      </View>
      <PlayerFavoriteButtons audio={audio} styles={styles} onAddToPlaylist={onAddToPlaylist} />
      <PlayerMenuAnchor
        audio={audio}
        styles={styles}
        isCached={isCached}
        showMenu={showMenu}
        setShowMenu={setShowMenu}
        visualState={visualState}
        onShowDetails={onShowDetails}
        onToggleCache={onToggleCache}
        onboardingTargetId={MENU_TARGET_ID}
        onOpenSoundSettings={onOpenSoundSettings}
      />
    </Animated.View>
  ),
)

import { type ColorValue } from 'react-native'
import { OnboardingHelpRow } from 'features/onboarding'
import { type PlaylistData } from 'entities/playlist'
import { type ArtworkPaletteColors } from '../lib/paletteColors'
import { PlaylistGlassCapsule } from './PlaylistGlassCapsule'
import { PlaylistHeaderMenu } from './PlaylistHeaderMenu'
import { PlaylistShareButton } from './PlaylistShareButton'
import { type TracksListData } from './usePlaylistNavigationOptions'

/**
 * Right top-bar island: help, the edit pencil (local playlists only), direct
 * share and the dots menu inside one glass capsule.
 * @param props - Playlist menu inputs, icon tint and palette.
 * @param props.iconColor - Icon tint from the palette presentation.
 * @param props.isLight - Active theme, used for the glass fallback.
 * @param props.onAddAllToPlaylist - Opens the batch add-to-playlist modal.
 * @param props.paletteColors - Palette colors for the capsule tint.
 * @param props.playlist - Playlist shown on the screen.
 * @param props.playlistTitle - Title used by offline notifications.
 * @param props.tracksData - Tracks the menu caches.
 */
export const PlaylistActionsIsland = ({
  iconColor,
  isLight,
  onAddAllToPlaylist,
  paletteColors,
  playlist,
  playlistTitle,
  tracksData,
}: {
  iconColor: ColorValue
  isLight: boolean
  onAddAllToPlaylist: (playlist: PlaylistData) => void
  paletteColors: ArtworkPaletteColors | null
  playlist: PlaylistData
  playlistTitle: string
  tracksData: TracksListData
}) => (
  <PlaylistGlassCapsule isLight={isLight} paletteColors={paletteColors}>
    <OnboardingHelpRow tintColor={iconColor}>
      <PlaylistHeaderMenu
        isEditEnabled
        playlist={playlist}
        iconColor={iconColor}
        tracksData={tracksData}
        playlistTitle={playlistTitle}
        onboardingTargetId='playlist.menu'
        onAddAllToPlaylist={onAddAllToPlaylist}
        beforeMenu={<PlaylistShareButton playlist={playlist} iconColor={iconColor} />}
      />
    </OnboardingHelpRow>
  </PlaylistGlassCapsule>
)

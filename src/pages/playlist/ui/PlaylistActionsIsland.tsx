import { StyleSheet } from 'react-native'
import { OnboardingHelpRow } from 'features/onboarding'
import { type PlaylistData } from 'entities/playlist'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { PlaylistHeaderMenu } from './PlaylistHeaderMenu'
import { PlaylistIslandGlass } from './PlaylistIslandGlass'
import { PlaylistShareButton } from './PlaylistShareButton'
import { type TracksListData } from './usePlaylistNavigationOptions'

/**
 * Right top-bar island: help, the edit pencil (local playlists only), direct
 * share and the dots menu inside one shared glass capsule. Its icons follow the
 * glass lightness (theme text), not the artwork palette.
 * @param props - Playlist menu inputs and theme.
 * @param props.isLight - Active theme, selecting the shared glass recipe.
 * @param props.onAddAllToPlaylist - Opens the batch add-to-playlist modal.
 * @param props.playlist - Playlist shown on the screen.
 * @param props.playlistTitle - Title used by offline notifications.
 * @param props.tracksData - Tracks the menu caches.
 */
export const PlaylistActionsIsland = ({
  isLight,
  onAddAllToPlaylist,
  playlist,
  playlistTitle,
  tracksData,
}: {
  isLight: boolean
  onAddAllToPlaylist: (playlist: PlaylistData) => void
  playlist: PlaylistData
  playlistTitle: string
  tracksData: TracksListData
}) => {
  const { currentTheme } = useTheme()
  const iconColor = currentTheme.text

  return (
    <PlaylistIslandGlass
      edge='right'
      shape='capsule'
      isLight={isLight}
      style={styles.island}
      testID='playlist-actions-island'
    >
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
    </PlaylistIslandGlass>
  )
}

const styles = StyleSheet.create({
  island: {
    flexDirection: 'row',
    paddingHorizontal: INDENTS.lowest,
    paddingVertical: INDENTS.lowest,
  },
})

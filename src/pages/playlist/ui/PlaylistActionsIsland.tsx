import { useIsFocused, usePathname } from 'expo-router'
import { StyleSheet } from 'react-native'
import { OnboardingHelpRow } from 'features/onboarding'
import { type PlaylistData } from 'entities/playlist'
import { INDENTS, PLAYER_SIZES, useTheme } from 'shared/ui/theme'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { PlaylistHeaderMenu } from './PlaylistHeaderMenu'
import { PlaylistIslandGlass } from './PlaylistIslandGlass'
import { PlaylistShareButton } from './PlaylistShareButton'
import { HEADER_ICON_SIZE } from './styles'
import { type TracksListData } from './usePlaylistNavigationOptions'

// Every route that renders the playlist screen, whether opened from listen or search.
const PLAYLIST_ROUTES = new Set([
  '/listen/playlist',
  '/listen/preacher-playlist',
  '/search/playlist',
  '/search/preacher-playlist',
])

/**
 * Right top-bar island: help, the edit pencil (local playlists only), direct
 * share and the dots menu inside one shared glass capsule sized to the mini
 * player's pill height when it sits in the tab-bar line
 * (`PLAYER_SIZES.miniPlayerHeight`). Its icons follow the glass lightness
 * (theme text), not the artwork palette.
 * @param props - Playlist menu inputs and theme.
 * @param props.buildShareUrl - Page-specific link builder threaded to the share button.
 * @param props.cacheStatus - Shared cache-status snapshot for the menu tracks.
 * @param props.isLight - Active theme, selecting the shared glass recipe.
 * @param props.onAddAllToPlaylist - Opens the batch add-to-playlist modal.
 * @param props.playlist - Playlist shown on the screen.
 * @param props.playlistTitle - Title used by offline notifications.
 * @param props.tracksData - Tracks the menu caches.
 */
export const PlaylistActionsIsland = ({
  buildShareUrl,
  cacheStatus,
  isLight,
  onAddAllToPlaylist,
  playlist,
  playlistTitle,
  tracksData,
}: {
  buildShareUrl?: (playlist: PlaylistData) => string
  cacheStatus: PlaylistCacheStatus
  isLight: boolean
  onAddAllToPlaylist: (playlist: PlaylistData) => void
  playlist: PlaylistData
  playlistTitle: string
  tracksData: TracksListData
}) => {
  const { currentTheme } = useTheme()
  const iconColor = currentTheme.text
  const pathname = usePathname()
  const isFocused = useIsFocused()
  // A hidden screen from the other stack still matches the route set; only the
  // focused screen may own the page-level MENU fallback.
  const isPlaylistRoute = isFocused && PLAYLIST_ROUTES.has(pathname)

  return (
    <PlaylistIslandGlass
      edge='right'
      shape='capsule'
      isLight={isLight}
      style={styles.island}
      testID='playlist-actions-island'
    >
      <OnboardingHelpRow tintColor={iconColor} iconSize={HEADER_ICON_SIZE}>
        <PlaylistHeaderMenu
          isEditEnabled
          playlist={playlist}
          iconColor={iconColor}
          tracksData={tracksData}
          cacheStatus={cacheStatus}
          playlistTitle={playlistTitle}
          menuKeyFallback={isPlaylistRoute}
          onboardingTargetId='playlist.menu'
          onAddAllToPlaylist={onAddAllToPlaylist}
          beforeMenu={
            <PlaylistShareButton
              playlist={playlist}
              iconColor={iconColor}
              buildShareUrl={buildShareUrl}
            />
          }
        />
      </OnboardingHelpRow>
    </PlaylistIslandGlass>
  )
}

const styles = StyleSheet.create({
  island: {
    flexDirection: 'row',
    height: PLAYER_SIZES.miniPlayerHeight,
    paddingHorizontal: INDENTS.lowest,
  },
})

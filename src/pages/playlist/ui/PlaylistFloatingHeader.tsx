import { Platform, StyleSheet, View } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { TAB_BAR_ISLAND_HEIGHT, useWideHeaderTopOffset } from 'shared/ui/layout'
import { NATIVE_HEADER_SIDE_INSET } from '../lib/islandInset'
import { type PlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { PlaylistActionsIsland } from './PlaylistActionsIsland'
import { PlaylistBackIsland } from './PlaylistBackIsland'
import { type TracksListData } from './usePlaylistNavigationOptions'

/**
 * Floating top row of the playlist screen for wide layouts whose tab bar sits
 * at the top (desktop web, Android TV; see `useWideHeaderTopOffset`). Its top
 * edge is the tab island's top line, so the back island, tab island and right
 * actions share one baseline. On other platforms it renders nothing and the
 * native header islands stay unchanged.
 * @param props - Playlist menu inputs and theme for the right actions island.
 * @param props.buildShareUrl - Page-specific link builder threaded to the actions island.
 * @param props.cacheStatus - Shared cache-status snapshot for the menu tracks.
 * @param props.isLight - Active theme, selecting the shared glass recipe.
 * @param props.onAddAllToPlaylist - Opens the batch add-to-playlist modal.
 * @param props.playlist - Playlist shown on the screen.
 * @param props.playlistTitle - Title used by offline notifications.
 * @param props.tracksData - Tracks the menu caches.
 */
export const PlaylistFloatingHeader = ({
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
  const topOffset = useWideHeaderTopOffset()

  if (topOffset === null) return null

  // The native header pads its subviews on Android; the web JS header does not,
  // so the overlay reproduces only the native Toolbar padding and keeps the web
  // island gutter as it was.
  const sidePadding = Platform.OS === 'android' ? NATIVE_HEADER_SIDE_INSET : 0

  return (
    <View
      pointerEvents='box-none'
      testID='playlist-floating-header'
      style={[styles.row, { paddingHorizontal: sidePadding, top: topOffset }]}
    >
      <PlaylistBackIsland isLight={isLight} />
      <PlaylistActionsIsland
        isLight={isLight}
        playlist={playlist}
        tracksData={tracksData}
        cacheStatus={cacheStatus}
        playlistTitle={playlistTitle}
        buildShareUrl={buildShareUrl}
        onAddAllToPlaylist={onAddAllToPlaylist}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    height: TAB_BAR_ISLAND_HEIGHT,
    justifyContent: 'space-between',
    left: 0,
    position: 'absolute',
    right: 0,
    zIndex: 5,
  },
})

import { useAtom } from '@reatom/npm-react'
import { useMemo } from 'react'
import { cacheUpdateTriggerAtom } from 'entities/offline-cache'
import { type PlaylistData } from 'entities/playlist'
import { usePlaylistCacheStatus } from '../lib/usePlaylistCacheStatus'
import { PlaylistHeaderMenu } from './PlaylistHeaderMenu'
import { buildTracksListData } from './usePlaylistNavigationOptions'

/**
 * Mounts the playlist page header menu inside the player's playlist sheet.
 * The sheet lives in widgets, which may not import pages — the app layer
 * injects this component through the `playlistMenuComponent` slot.
 * @param root0 - Menu slot properties.
 * @param root0.playlist - Playlist whose header menu is opened.
 */
export const PlaylistSheetMenu = ({ playlist }: { playlist: PlaylistData }) => {
  const tracksData = useMemo(
    () => buildTracksListData(playlist.sermons, playlist.artwork, playlist.cover?.blurhash ?? null),
    [playlist],
  )
  const [cacheTrigger] = useAtom(cacheUpdateTriggerAtom)
  // The sheet lives outside the playlist screen, so it owns its own sweep.
  const cacheStatus = usePlaylistCacheStatus(tracksData, cacheTrigger)

  return (
    <PlaylistHeaderMenu
      playlist={playlist}
      tracksData={tracksData}
      cacheStatus={cacheStatus}
      playlistTitle={playlist.title}
      accessibilityLabel={`Меню плейлиста ${playlist.title}`}
    />
  )
}

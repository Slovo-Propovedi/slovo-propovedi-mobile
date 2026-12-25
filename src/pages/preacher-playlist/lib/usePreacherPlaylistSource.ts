import { useEffect, useMemo } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { usePreacherSermons } from '../../preacher/lib/usePreacherSermons'

const VIRTUAL_PLAYLIST_ID_PREFIX = 'preacher:'

/**
 * Builds the virtual playlist of a preacher: the full name becomes the title,
 * the cover stays empty so the branded fallback artwork paints the hero, and
 * every page of the preacher's sermons is drained into the list.
 * @param artist - Parsed preacher name from the route params.
 * @returns Loading flag (until every page is drained) and the virtual playlist.
 */
export const usePreacherPlaylistSource = (artist: string) => {
  const { hasMore, isLoading, isLoadingMore, items, loadMore, loadMoreFailed } =
    usePreacherSermons(artist)

  useEffect(() => {
    if (!hasMore || isLoading || isLoadingMore || loadMoreFailed) return
    void loadMore()
  }, [hasMore, isLoading, isLoadingMore, loadMore, loadMoreFailed])

  const playlist = useMemo<PlaylistData | undefined>(
    () =>
      artist
        ? {
            artwork: null,
            id: `${VIRTUAL_PLAYLIST_ID_PREFIX}${artist}`,
            sermons: items,
            title: artist,
          }
        : undefined,
    [artist, items],
  )

  const hasPendingPages = hasMore && !loadMoreFailed

  return { isLoading: isLoading || isLoadingMore || hasPendingPages, playlist }
}

import { useMemo } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { usePreacherSermons } from '../../preacher/lib/usePreacherSermons'

const VIRTUAL_PLAYLIST_ID_PREFIX = 'preacher:'

/**
 * Builds the virtual playlist of a preacher: the full name becomes the title,
 * the cover stays empty so the branded fallback artwork paints the hero, and
 * the next sermon page loads on demand when the list end is reached.
 * @param artist - Parsed preacher name from the route params.
 * @returns First-page loading flag, next-page loading flag, pagination state and
 *   the virtual playlist (the first page renders immediately, later pages merge
 *   as they are requested).
 */
export const usePreacherPlaylistSource = (artist: string) => {
  const { hasMore, isLoading, isLoadingMore, items, loadMore } = usePreacherSermons(artist)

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

  return { hasMore, isLoading, isLoadingMore, loadMore, playlist }
}

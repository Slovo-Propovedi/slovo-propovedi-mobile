import { useCallback } from 'react'
import { fetchPreacherSermonsPage } from './fetchPreacherSermonsPage'
import { usePaginatedSermons } from './usePaginatedSermons'

/**
 * Cursor-paged sermons of one preacher name. `GET /sermons` has no artist
 * filter, so the first page and every `loadMore` skip pages where `search`
 * matched only the title/book/description. An artist change starts a new
 * generation, so an in-flight page of the previous artist is dropped instead of
 * leaking into the new list.
 * @param artist - Preacher name from the route params; blank disables fetching.
 */
export const usePreacherSermons = (artist: string) => {
  const trimmedArtist = artist.trim()
  const loadPage = useCallback(
    (cursor?: string) => fetchPreacherSermonsPage(trimmedArtist, cursor),
    [trimmedArtist],
  )

  return usePaginatedSermons(trimmedArtist, loadPage)
}

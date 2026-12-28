import { useCallback } from 'react'
import { fetchPreacherSermonsByIdPage } from './fetchPreacherSermonsByIdPage'
import { usePaginatedSermons } from './usePaginatedSermons'

/**
 * Cursor-paged sermons of one preacher uuid through `GET /preachers/{id}/sermons`.
 * A preacher change starts a new generation, so an in-flight page of the
 * previous preacher is dropped instead of leaking into the new list.
 * @param preacherId - Preacher uuid; blank disables fetching.
 */
export const usePreacherSermonsById = (preacherId: string) => {
  const trimmedId = preacherId.trim()
  const loadPage = useCallback(
    (cursor?: string) => fetchPreacherSermonsByIdPage(trimmedId, cursor),
    [trimmedId],
  )

  return usePaginatedSermons(trimmedId, loadPage)
}

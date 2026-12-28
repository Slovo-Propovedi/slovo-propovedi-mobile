import { useCtx } from '@reatom/npm-react'
import { useCallback, useMemo } from 'react'
import { fetchPreacherSermonsByIdPage } from './fetchPreacherSermonsByIdPage'
import { createPreacherSermonsCache } from './sermonsCache'
import { usePaginatedSermons } from './usePaginatedSermons'

/**
 * Cursor-paged sermons of one preacher uuid through `GET /preachers/{id}/sermons`.
 * The loaded pages are cached per uuid: a warm/persisted snapshot renders
 * immediately and refreshes in the background, and `loadMore` extends the
 * cache. A preacher change starts a new generation, so an in-flight page of the
 * previous preacher is dropped instead of leaking into the new list.
 * @param preacherId - Preacher uuid; blank disables fetching.
 */
export const usePreacherSermonsById = (preacherId: string) => {
  const ctx = useCtx()
  const trimmedId = preacherId.trim()
  const loadPage = useCallback(
    (cursor?: string) => fetchPreacherSermonsByIdPage(trimmedId, cursor),
    [trimmedId],
  )
  const cache = useMemo(() => createPreacherSermonsCache(ctx), [ctx])

  return usePaginatedSermons(trimmedId, loadPage, cache)
}

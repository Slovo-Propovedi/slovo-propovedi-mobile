import { useCallback, useEffect, useRef, useState } from 'react'
import { type SermonData } from 'entities/sermon'
import { loadFirstSermonsPage } from './loadFirstSermonsPage'
import { initialSermonsState, loadMoreSermons, type LoadSermonPage } from './paginatedSermons'
import { type SermonsCache } from './sermonsCache'

/**
 * Cursor-paged sermon list shared by the artist-name and preacher-uuid
 * sources. Changing `sourceKey` starts a new generation and drops late pages;
 * an optional cache paints a stored snapshot first and refreshes it.
 * @param sourceKey - Identity of the source; blank disables fetching.
 * @param loadPage - Fetches the first page or the page after a cursor.
 * @param cache - Optional per-source snapshot cache.
 */
export const usePaginatedSermons = (
  sourceKey: string,
  loadPage: LoadSermonPage,
  cache?: SermonsCache,
) => {
  const initial = initialSermonsState(sourceKey, cache)
  const [items, setItems] = useState<SermonData[]>(initial.items)
  const [hasMore, setHasMore] = useState(initial.hasMore)
  const [isLoading, setIsLoading] = useState(initial.isLoading)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreFailed, setLoadMoreFailed] = useState(false)
  const [syncedKey, setSyncedKey] = useState(sourceKey)

  // Adjust derived state during render on a source change: cached items paint
  // immediately, otherwise the first-page loader shows.
  if (syncedKey !== sourceKey) {
    const next = initialSermonsState(sourceKey, cache)
    setSyncedKey(sourceKey)
    setItems(next.items)
    setHasMore(next.hasMore)
    setIsLoading(next.isLoading)
    setIsLoadingMore(false)
    setLoadMoreFailed(false)
  }

  const sourceKeyRef = useRef('')
  const loadPageRef = useRef(loadPage)
  const cacheRef = useRef(cache)
  const cursorRef = useRef<null | string>(null)
  const isLoadingMoreRef = useRef(false)
  const generationRef = useRef(0)
  const refreshEpochRef = useRef(0)
  const itemsRef = useRef(items)

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(() => {
    loadPageRef.current = loadPage
    cacheRef.current = cache
    const generation = ++generationRef.current
    sourceKeyRef.current = sourceKey
    cursorRef.current = null
    isLoadingMoreRef.current = false
    refreshEpochRef.current += 1

    void loadFirstSermonsPage({
      cache,
      cursorRef,
      generation,
      generationRef,
      itemsRef,
      loadPageRef,
      refreshEpochRef,
      setHasMore,
      setIsLoading,
      setItems,
      setLoadMoreFailed,
      sourceKey,
    })
  }, [cache, loadPage, sourceKey])

  const loadMore = useCallback(
    () =>
      loadMoreSermons({
        cacheRef,
        cursorRef,
        generationRef,
        isLoadingMoreRef,
        itemsRef,
        loadPageRef,
        refreshEpochRef,
        setHasMore,
        setIsLoadingMore,
        setItems,
        setLoadMoreFailed,
        sourceKeyRef,
      }),
    [],
  )

  return { hasMore, isLoading, isLoadingMore, items, loadMore, loadMoreFailed }
}

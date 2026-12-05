import { useFocusEffect } from 'expo-router'
import { useCallback, useMemo, useRef, useState } from 'react'
import { type APITypes, fetchCoversPage } from 'shared/api'
import { loadCacheFirst } from 'shared/lib/session-cache'
import { reportError } from 'shared/model/error-dialog'
import { coversPageCache, coversPageCacheKey } from './coversPageCache'

const LOAD_ERROR_MESSAGE = 'Не удалось загрузить обложки'

/**
 * First page of the covers catalog with stale-while-revalidate: the cached
 * page of the current query/sort combination paints at once (a hit clears the
 * loading state without waiting for the network), the server answer replaces
 * it in the background, and a failed revalidation keeps the cached page.
 * Reloaded on focus, after the debounced search and after a sort change; the
 * page is written through to the bounded session cache.
 * @param filters - Current filter inputs and the request-generation guard.
 * @param filters.order - Effective sort direction of the first page.
 * @param filters.query - Search term of the first page.
 * @param filters.readGeneration - Reads the current request generation.
 * @param filters.sortBy - Server sort key of the first page.
 * @param filters.startNewGeneration - Bumps and returns the request generation.
 */
export const useCoversFirstPage = (filters: {
  order: APITypes.CoversControllerFindAllOrder
  query: string
  readGeneration: () => number
  sortBy: APITypes.CoversControllerFindAllSortBy
  startNewGeneration: () => number
}) => {
  const { order, query, readGeneration, sortBy, startNewGeneration } = filters
  const [covers, setCovers] = useState<APITypes.CoverDto[]>([])
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const hasLoadedRef = useRef(false)
  const cacheKey = useMemo(() => coversPageCacheKey(query, sortBy, order), [order, query, sortBy])

  const applyFirstPage = useCallback((page: APITypes.CoversListDto) => {
    setCovers(page.items)
    setTotal(page.total)
    hasLoadedRef.current = true
  }, [])

  const applyCachedPage = useCallback(
    (page: APITypes.CoversListDto) => {
      applyFirstPage(page)
      setIsLoading(false)
    },
    [applyFirstPage],
  )

  const appendPage = useCallback((page: APITypes.CoversListDto) => {
    setCovers(current => [...current, ...page.items])
    setTotal(page.total)
  }, [])

  const loadFirstPage = useCallback(async () => {
    const generation = startNewGeneration()
    const showSkeleton = !hasLoadedRef.current
    if (showSkeleton) {
      setIsLoading(true)
      setIsError(false)
    }
    const fetchPage = () =>
      coversPageCache.fetchThrough(cacheKey, () => fetchCoversPage(query, 0, sortBy, order))

    try {
      const page = await loadCacheFirst({
        cache: coversPageCache,
        cacheKey,
        fetcher: fetchPage,
        onCached: cached => {
          if (readGeneration() !== generation) return
          applyCachedPage(cached)
        },
      })
      if (readGeneration() !== generation) return
      applyFirstPage(page)
    } catch (error) {
      if (readGeneration() !== generation) return
      // A failed refresh or search keeps the previous page visible; only a
      // failed first load becomes the empty-state error.
      if (!hasLoadedRef.current) setIsError(true)
      reportError(error, LOAD_ERROR_MESSAGE)
    } finally {
      if (readGeneration() === generation) {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [
    applyCachedPage,
    applyFirstPage,
    cacheKey,
    order,
    query,
    readGeneration,
    sortBy,
    startNewGeneration,
  ])

  useFocusEffect(
    useCallback(() => {
      void loadFirstPage()
    }, [loadFirstPage]),
  )

  const refresh = useCallback(() => {
    setIsRefreshing(true)
    return loadFirstPage()
  }, [loadFirstPage])

  return { appendPage, covers, isError, isLoading, isRefreshing, refresh, total }
}

import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { type APITypes, fetchCoversPage } from 'shared/api'
import { useDebounce } from 'shared/lib/hooks/useDebounce'
import { reportError } from 'shared/model/error-dialog'

interface CoversState {
  covers: APITypes.CoverDto[]
  hasMore: boolean
  isError: boolean
  isLoading: boolean
  isLoadingMore: boolean
  isRefreshing: boolean
  loadMore: () => Promise<void>
  refresh: () => Promise<void>
  search: string
  setSearch: (search: string) => void
  setSortBy: (sortBy: APITypes.CoversControllerFindAllSortBy) => void
  sortBy: APITypes.CoversControllerFindAllSortBy
}

const SEARCH_DEBOUNCE_MS = 400
const LOAD_ERROR_MESSAGE = 'Не удалось загрузить обложки'
const DEFAULT_SORT: APITypes.CoversControllerFindAllSortBy = 'uploadedAt'

/**
 * Covers catalog (`GET /covers`) with server-side search, sorting and offset
 * pagination: the first page is fetched on focus, after a debounced search
 * change and after a sort change; `loadMore` appends the next page, and
 * `total` decides the end of the list. Search, sort and pull-to-refresh all
 * reset the offset to zero.
 */
export const useCovers = (): CoversState => {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<APITypes.CoversControllerFindAllSortBy>(DEFAULT_SORT)
  const [covers, setCovers] = useState<APITypes.CoverDto[]>([])
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const generationRef = useRef(0)
  const hasLoadedRef = useRef(false)
  const isLoadingMoreRef = useRef(false)

  const debouncedSetQuery = useDebounce(setQuery, SEARCH_DEBOUNCE_MS, [])

  useEffect(() => {
    debouncedSetQuery(search)
  }, [search, debouncedSetQuery])

  const loadFirstPage = useCallback(async () => {
    const generation = ++generationRef.current
    setIsLoading(true)
    setIsError(false)

    try {
      const page = await fetchCoversPage(query, 0, sortBy)
      if (generationRef.current !== generation) return
      setCovers(page.items)
      setTotal(page.total)
      hasLoadedRef.current = true
    } catch (error) {
      if (generationRef.current !== generation) return
      // A failed refresh or search keeps the previous page visible; only a
      // failed first load becomes the empty-state error.
      if (!hasLoadedRef.current) setIsError(true)
      reportError(error, LOAD_ERROR_MESSAGE)
    } finally {
      if (generationRef.current === generation) {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    }
  }, [query, sortBy])

  useFocusEffect(
    useCallback(() => {
      void loadFirstPage()
    }, [loadFirstPage]),
  )

  const refresh = useCallback(() => {
    setIsRefreshing(true)
    return loadFirstPage()
  }, [loadFirstPage])

  const loadMore = useCallback(async () => {
    if (isLoading || isLoadingMoreRef.current || covers.length >= total) return

    // Captured at invocation: a search or sort change bumps the generation
    // while the page is in flight, and its rows must never append to the new
    // result set.
    const generation = generationRef.current
    isLoadingMoreRef.current = true
    setIsLoadingMore(true)

    try {
      const page = await fetchCoversPage(query, covers.length, sortBy)
      if (generationRef.current !== generation) return
      setCovers(current => [...current, ...page.items])
      setTotal(page.total)
    } catch (error) {
      if (generationRef.current === generation) reportError(error, LOAD_ERROR_MESSAGE)
    } finally {
      isLoadingMoreRef.current = false
      setIsLoadingMore(false)
    }
  }, [covers.length, isLoading, query, sortBy, total])

  return {
    covers,
    hasMore: covers.length < total,
    isError,
    isLoading,
    isLoadingMore,
    isRefreshing,
    loadMore,
    refresh,
    search,
    setSearch,
    setSortBy,
    sortBy,
  }
}

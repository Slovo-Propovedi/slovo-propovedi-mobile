import { useCallback, useRef, useState } from 'react'
import { type APITypes, fetchCoversPage } from 'shared/api'
import { reportError } from 'shared/model/error-dialog'
import { useCoversFilters } from './useCoversFilters'
import { useCoversFirstPage } from './useCoversFirstPage'

interface CoversState {
  covers: APITypes.CoverDto[]
  hasMore: boolean
  isError: boolean
  isLoading: boolean
  isLoadingMore: boolean
  isRefreshing: boolean
  loadMore: () => Promise<void>
  order: APITypes.CoversControllerFindAllOrder
  refresh: () => Promise<void>
  search: string
  setSearch: (search: string) => void
  setSortBy: (sortBy: APITypes.CoversControllerFindAllSortBy) => void
  sortBy: APITypes.CoversControllerFindAllSortBy
  toggleOrder: () => void
}

const LOAD_ERROR_MESSAGE = 'Не удалось загрузить обложки'

/**
 * Covers catalog (`GET /covers`) with server-side search, sorting and offset
 * pagination: the cached first page of the current query/sort/direction
 * combination paints instantly and revalidates in the background, `loadMore`
 * appends the next page, and `total` decides the end of the list. Search, sort,
 * direction and pull-to-refresh all reset the offset to zero.
 */
export const useCovers = (): CoversState => {
  const {
    order,
    query,
    readGeneration,
    search,
    setSearch,
    setSortBy,
    sortBy,
    startNewGeneration,
    toggleOrder,
  } = useCoversFilters()
  const { appendPage, covers, isError, isLoading, isRefreshing, refresh, total } =
    useCoversFirstPage({
      order,
      query,
      readGeneration,
      sortBy,
      startNewGeneration,
    })
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const isLoadingMoreRef = useRef(false)

  const loadMore = useCallback(async () => {
    if (isLoading || isLoadingMoreRef.current || covers.length >= total) return

    // Captured at invocation: a search or sort change bumps the generation
    // while the page is in flight, and its rows must never append to the new
    // result set.
    const generation = readGeneration()
    isLoadingMoreRef.current = true
    setIsLoadingMore(true)

    try {
      const page = await fetchCoversPage(query, covers.length, sortBy, order)
      if (readGeneration() !== generation) return
      appendPage(page)
    } catch (error) {
      if (readGeneration() === generation) reportError(error, LOAD_ERROR_MESSAGE)
    } finally {
      isLoadingMoreRef.current = false
      setIsLoadingMore(false)
    }
  }, [appendPage, covers.length, isLoading, order, query, readGeneration, sortBy, total])

  return {
    covers,
    hasMore: covers.length < total,
    isError,
    isLoading,
    isLoadingMore,
    isRefreshing,
    loadMore,
    order,
    refresh,
    search,
    setSearch,
    setSortBy,
    sortBy,
    toggleOrder,
  }
}

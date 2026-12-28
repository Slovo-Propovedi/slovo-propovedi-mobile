import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { preachersApi } from 'shared/api'
import { useDebounce } from 'shared/lib/hooks/useDebounce'
import { reportError } from 'shared/model/error-dialog'
import { type PreacherItem } from '../model'
import { mapPreacherEntityToPreacherItem } from './mapPreacherEntityToPreacherItem'

const PREACHERS_PAGE_SIZE = 20
const SEARCH_DEBOUNCE_MS = 300
const LOAD_ERROR_MESSAGE = 'Не удалось загрузить проповедников'

interface PreachersState {
  hasMore: boolean
  isError: boolean
  isLoading: boolean
  isLoadingMore: boolean
  isRefreshing: boolean
  loadMore: () => void
  preachers: PreacherItem[]
  refresh: () => void
}

/**
 * Preachers catalog (`GET /preachers`). The endpoint accepts only `search` and
 * returns the full list, so pages are revealed client-side: the first page is
 * the first `PREACHERS_PAGE_SIZE` rows and `loadMore` appends the next slice
 * without a request (`isLoadingMore` stays `false`). The search term is
 * debounced and sent to the server; an in-flight response for a previous term
 * is discarded.
 * @param search - Preacher name query; blank sends no `search` param.
 */
export const usePreachers = (search = ''): PreachersState => {
  const [term, setTerm] = useState(search)
  const [allPreachers, setAllPreachers] = useState<PreacherItem[]>([])
  const [visibleCount, setVisibleCount] = useState(PREACHERS_PAGE_SIZE)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isError, setIsError] = useState(false)
  const [refreshToken, setRefreshToken] = useState(0)
  const generationRef = useRef(0)
  const isRefreshRef = useRef(false)

  const debouncedSetTerm = useDebounce(setTerm, SEARCH_DEBOUNCE_MS, [])

  useEffect(() => {
    debouncedSetTerm(search)
  }, [search, debouncedSetTerm])

  useEffect(() => {
    let isActive = true
    const generation = ++generationRef.current
    const isRefresh = isRefreshRef.current
    isRefreshRef.current = false

    const load = async () => {
      if (isRefresh) setIsRefreshing(true)
      else {
        setIsLoading(true)
        setIsError(false)
        setAllPreachers([])
        setVisibleCount(PREACHERS_PAGE_SIZE)
      }

      try {
        const response = await preachersApi
          .getPreachers()
          .preacherControllerFindAll({ search: term.trim() || undefined })
        if (!isActive || generationRef.current !== generation) return
        setAllPreachers(response.preachers.map(mapPreacherEntityToPreacherItem))
      } catch (error) {
        if (!isActive || generationRef.current !== generation) return
        if (!isRefresh) setIsError(true)
        reportError(error, LOAD_ERROR_MESSAGE)
      } finally {
        if (isActive && generationRef.current === generation) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    void load()

    return () => {
      isActive = false
    }
  }, [term, refreshToken])

  const refresh = useCallback(() => {
    isRefreshRef.current = true
    setRefreshToken(token => token + 1)
  }, [])

  const preachers = useMemo(() => allPreachers.slice(0, visibleCount), [allPreachers, visibleCount])
  const hasMore = visibleCount < allPreachers.length

  const loadMore = useCallback(() => {
    if (isLoading || !hasMore) return
    setVisibleCount(current => Math.min(current + PREACHERS_PAGE_SIZE, allPreachers.length))
  }, [allPreachers.length, hasMore, isLoading])

  return {
    hasMore,
    isError,
    isLoading,
    isLoadingMore: false,
    isRefreshing,
    loadMore,
    preachers,
    refresh,
  }
}

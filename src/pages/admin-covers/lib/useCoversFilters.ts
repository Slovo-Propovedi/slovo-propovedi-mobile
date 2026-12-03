import { useCallback, useEffect, useRef, useState } from 'react'
import { type APITypes } from 'shared/api'
import { coversSchemas } from 'shared/api/generated'
import { useDebounce } from 'shared/lib/hooks/useDebounce'

const SEARCH_DEBOUNCE_MS = 400
const DEFAULT_SORT: APITypes.CoversControllerFindAllSortBy =
  coversSchemas.coversControllerFindAllQuerySortByDefault

/**
 * Search and sort inputs of the covers catalog. The generation guard lives with
 * them: bumping it at the setter invalidates an in-flight page synchronously,
 * before the reload effect commits, so a stale response can never append.
 */
export const useCoversFilters = () => {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<APITypes.CoversControllerFindAllSortBy>(DEFAULT_SORT)
  const generationRef = useRef(0)

  const startNewGeneration = useCallback(() => {
    generationRef.current += 1
    return generationRef.current
  }, [])

  const readGeneration = useCallback(() => generationRef.current, [])

  // A no-op change must not bump the generation: the mount debounce echo of the
  // empty search would otherwise invalidate the in-flight first page and leave
  // the screen loading forever (nothing re-triggers the reload).
  const changeQuery = useCallback(
    (nextQuery: string) => {
      if (nextQuery === query) return
      startNewGeneration()
      setQuery(nextQuery)
    },
    [query, startNewGeneration],
  )

  const changeSortBy = useCallback(
    (nextSortBy: APITypes.CoversControllerFindAllSortBy) => {
      if (nextSortBy === sortBy) return
      startNewGeneration()
      setSortBy(nextSortBy)
    },
    [sortBy, startNewGeneration],
  )

  const debouncedSetQuery = useDebounce(changeQuery, SEARCH_DEBOUNCE_MS, [query])

  useEffect(() => {
    debouncedSetQuery(search)
  }, [search, debouncedSetQuery])

  return {
    query,
    readGeneration,
    search,
    setSearch,
    setSortBy: changeSortBy,
    sortBy,
    startNewGeneration,
  }
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { type APITypes } from 'shared/api'
import { coversSchemas } from 'shared/api/generated'
import { useDebounce } from 'shared/lib/hooks/useDebounce'

const SEARCH_DEBOUNCE_MS = 400
const DEFAULT_SORT: APITypes.CoversControllerFindAllSortBy =
  coversSchemas.coversControllerFindAllQuerySortByDefault

// Per-key direction the server applies when `order` is omitted. Keeping the
// stored order absent (undefined) uses that server default directly; the
// effective value is derived only for the wire request and the toggle icon.
const DEFAULT_ORDER_BY_SORT: Record<
  APITypes.CoversControllerFindAllSortBy,
  APITypes.CoversControllerFindAllOrder
> = {
  id: 'desc',
  name: 'asc',
  uploadedAt: 'desc',
}

/**
 * Search, sort and direction inputs of the covers catalog. The direction is
 * stored as an optional override: absent keeps the per-key server default, and
 * once the user toggles it the explicit choice survives sort-key changes. The
 * generation guard lives with them: bumping it at the setter invalidates an
 * in-flight page synchronously, before the reload effect commits, so a stale
 * response can never append.
 */
export const useCoversFilters = () => {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<APITypes.CoversControllerFindAllSortBy>(DEFAULT_SORT)
  const [orderOverride, setOrderOverride] = useState<
    APITypes.CoversControllerFindAllOrder | undefined
  >(undefined)
  const order = orderOverride ?? DEFAULT_ORDER_BY_SORT[sortBy]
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

  // The direction is an independent user choice: a new sort key keeps the
  // explicit override (or the per-key server default until the first toggle).
  const changeSortBy = useCallback(
    (nextSortBy: APITypes.CoversControllerFindAllSortBy) => {
      if (nextSortBy === sortBy) return
      startNewGeneration()
      setSortBy(nextSortBy)
    },
    [sortBy, startNewGeneration],
  )

  const toggleOrder = useCallback(() => {
    startNewGeneration()
    setOrderOverride(order === 'asc' ? 'desc' : 'asc')
  }, [order, startNewGeneration])

  const debouncedSetQuery = useDebounce(changeQuery, SEARCH_DEBOUNCE_MS, [query])

  useEffect(() => {
    debouncedSetQuery(search)
  }, [search, debouncedSetQuery])

  return {
    order,
    query,
    readGeneration,
    search,
    setSearch,
    setSortBy: changeSortBy,
    sortBy,
    startNewGeneration,
    toggleOrder,
  }
}

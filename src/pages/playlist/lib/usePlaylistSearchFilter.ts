import { useAtom } from '@reatom/npm-react'
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { type SermonData } from 'entities/sermon'
import { useDebounce } from 'shared/lib/hooks/useDebounce'
import { playlistSearchQueryAtom } from '../model'
import { filterSermonsByQuery } from './filterSermonsByQuery'

// Same quiet period as the search page's paged query (`usePagedSearch`), so
// typing feels identical on both screens.
const FILTER_DEBOUNCE_MS = 400

/**
 * Debounced in-place filter for the playlist pill. The query lives in the
 * page-local atom (the pill writes it); the committed filter text trails it by
 * one debounce window so the list never churns on every keystroke.
 * @param sermons - Full sermon list of the opened playlist.
 * @returns Matching sermons and whether a filter is currently applied.
 */
export const usePlaylistSearchFilter = (sermons: SermonData[]) => {
  const [query, setQuery] = useAtom(playlistSearchQueryAtom)
  const [filterQuery, setFilterQuery] = useState('')
  const applyFilterQuery = useDebounce(setFilterQuery, FILTER_DEBOUNCE_MS)

  useEffect(() => {
    applyFilterQuery(query)
  }, [applyFilterQuery, query])

  // React Navigation can keep a previously opened playlist screen mounted and
  // frozen, so the module-level atom may still hold its query. Clear it on mount
  // before the debounce effect can commit that stale value to this screen.
  useLayoutEffect(() => {
    setQuery('')
  }, [setQuery])

  // The screen itself may also unmount (a different route, a fresh navigation
  // stack), so clear the query there too.
  useEffect(
    () => () => {
      setQuery('')
    },
    [setQuery],
  )

  const filteredSermons = useMemo(
    () => filterSermonsByQuery(sermons, filterQuery),
    [sermons, filterQuery],
  )

  return {
    filteredSermons,
    isFilterActive: filterQuery.trim().length > 0,
    isQueryEmpty: query.trim().length === 0,
  }
}

import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useState } from 'react'
import { searchQueryAtom } from 'features/sermon-search'
import { isSearchHistoryLoadedAtom, loadSearchHistoryAction } from 'entities/search-history'
import { type SermonData } from 'entities/sermon'
import { useIsWideLayout } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { submittedSearchQueryAtom } from '../model/searchSession'
import { type SearchScope } from '../ui/searchScopeLabels'
import { type SearchGroup, toSearchGroup } from './searchGroup'
import { MIN_RESULTS_VIEW_LENGTH } from './searchThresholds'
import { usePagedSearch } from './usePagedSearch'
import { useResetSubmittedOnEmptyQuery } from './useResetSubmittedOnEmptyQuery'
import { useResultsTransition } from './useResultsTransition'
import { useSearchSubmit } from './useSearchSubmit'

/**
 * State and derived pose of the search page: live/submitted query, scope and
 * group selections, the paginated results, the morph clocks and the suggestion
 * visibility flag.
 * @param params - Page callbacks.
 * @param params.onFirstSermonChange - Receives the first result sermon.
 */
export const useSearchPageState = ({
  onFirstSermonChange,
}: {
  onFirstSermonChange?: (sermon: SermonData | undefined) => void
}) => {
  const [query] = useAtom(searchQueryAtom)
  const [submittedQuery] = useAtom(submittedSearchQueryAtom)
  const [isHistoryLoaded] = useAtom(isSearchHistoryLoadedAtom)
  const loadSearchHistory = useAction(loadSearchHistoryAction)
  const isWide = useIsWideLayout()
  const [scope, setScope] = useState<SearchScope>('listen')
  const [group, setGroup] = useState<SearchGroup>('sermons')
  const handleSubmit = useSearchSubmit()
  const showResults = query.trim().length >= MIN_RESULTS_VIEW_LENGTH
  // Pure derivation: editing or clearing the query un-submits by itself.
  const isSubmitted = submittedQuery !== null && submittedQuery === query
  const paged = usePagedSearch(scope === 'listen' ? query : '')
  const firstSermon = paged.sermons.items[0]

  useEffect(() => {
    if (!isHistoryLoaded) void loadSearchHistory()
  }, [isHistoryLoaded, loadSearchHistory])

  useEffect(() => {
    onFirstSermonChange?.(firstSermon)
  }, [firstSermon, onFirstSermonChange])

  useResetSubmittedOnEmptyQuery(query)

  const handleScopeChange = useCallback((key: string) => {
    setScope(key === 'read' ? 'read' : 'listen')
  }, [])

  const handleGroupChange = useCallback((key: string) => {
    setGroup(toSearchGroup(key))
  }, [])

  // Wide drops the title and moves the scope select into the field row.
  const scopeControls = isWide ? { onChange: handleScopeChange, value: scope } : undefined
  // The wide category row aligns its first pill with the field magnifier.
  const categoriesInset = isWide ? INDENTS.high + INDENTS.middle : undefined

  // The title folds off the query threshold; the scope ⇄ group slot folds off
  // the submitted pose. Two independent clocks keep the drivers separate.
  const { isSettled, titleStyle } = useResultsTransition(showResults)
  const { categoriesStyle, scopeStyle } = useResultsTransition(isSubmitted)
  // Typing hints persist regardless of field focus: visible while the query
  // has text in the listen scope, hidden by the submitted pose or a clear.
  const showSuggestions = query.trim() !== '' && !isSubmitted && scope === 'listen'

  return {
    categoriesInset,
    categoriesStyle,
    group,
    handleGroupChange,
    handleScopeChange,
    handleSubmit,
    isSettled,
    isSubmitted,
    isWide,
    paged,
    query,
    scope,
    scopeControls,
    scopeStyle,
    showResults,
    showSuggestions,
    titleStyle,
  }
}

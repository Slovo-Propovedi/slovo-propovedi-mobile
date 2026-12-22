import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useState } from 'react'
import { View } from 'react-native'
import { searchQueryAtom } from 'features/sermon-search'
import { type PlaylistData } from 'entities/playlist'
import { isSearchHistoryLoadedAtom, loadSearchHistoryAction } from 'entities/search-history'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { ROW_HORIZONTAL_MARGIN } from 'entities/track-list'
import { useIsWideLayout } from 'shared/ui/layout'
import { INDENTS } from 'shared/ui/theme'
import { type SearchGroup, toSearchGroup } from '../lib/searchGroup'
import { MIN_RESULTS_VIEW_LENGTH } from '../lib/searchThresholds'
import { usePagedSearch } from '../lib/usePagedSearch'
import { useResetSubmittedOnEmptyQuery } from '../lib/useResetSubmittedOnEmptyQuery'
import { useResultsTransition } from '../lib/useResultsTransition'
import { useSearchResultActions } from '../lib/useSearchResultActions'
import { useSearchSubmit } from '../lib/useSearchSubmit'
import { submittedSearchQueryAtom } from '../model/searchSession'
import { SearchChrome } from './SearchChrome'
import { SearchHintsRow } from './SearchHintsRow'
import { SearchMorphBlock } from './SearchMorphBlock'
import { SearchPageContent } from './SearchPageContent'
import { SearchPageField } from './SearchPageField'
import { SEARCH_SCOPE_LABELS, type SearchScope } from './searchScopeLabels'
import { styles } from './SearchScreen.styles'
import { SearchSuggestionsBlock } from './SearchSuggestionsBlock'

export const SearchScreen = ({
  onAddToPlaylist,
  onFirstSermonChange,
  onPlaylistPress,
  onPreacherPress,
  onSermonPress,
}: {
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onFirstSermonChange?: (sermon: SermonData | undefined) => void
  onPlaylistPress: (playlist: PlaylistData) => void
  onPreacherPress: (artist: string) => void
  onSermonPress: (sermon: SermonData) => void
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
  const { handlePreacherPress, handleRemoveFromSearchHistory, handleSermonPress } =
    useSearchResultActions({ onPreacherPress, onSermonPress })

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

  return (
    <View style={styles.container}>
      {isWide ? null : <SearchChrome titleStyle={titleStyle} isHidden={showResults && isSettled} />}
      <SearchPageField
        onSubmit={handleSubmit}
        isSubmitted={isSubmitted}
        scopeControls={scopeControls}
        contextLabel={SEARCH_SCOPE_LABELS[scope]}
      />
      <SearchMorphBlock
        group={group}
        scope={scope}
        showScopeRow={!isWide}
        scopeStyle={scopeStyle}
        isExpanded={isSubmitted}
        categoriesStyle={categoriesStyle}
        categoriesInset={categoriesInset}
        onChangeGroup={handleGroupChange}
        onChangeScope={handleScopeChange}
      />
      <SearchHintsRow
        query={query}
        scope={scope}
        showResults={showResults}
        showSuggestions={showSuggestions}
      />
      <SearchSuggestionsBlock query={query} isVisible={showSuggestions} />
      <SearchPageContent
        group={group}
        paged={paged}
        query={query}
        scope={scope}
        showResults={showResults}
        onAddToPlaylist={onAddToPlaylist}
        onPlaylistPress={onPlaylistPress}
        onSermonPress={handleSermonPress}
        onPreacherPress={handlePreacherPress}
        rowGutter={isWide ? INDENTS.high : ROW_HORIZONTAL_MARGIN}
        onRemoveFromSearchHistory={handleRemoveFromSearchHistory}
      />
    </View>
  )
}

import { useAction, useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { searchQueryAtom } from 'features/sermon-search'
import { type PlaylistData } from 'entities/playlist'
import { isSearchHistoryLoadedAtom, loadSearchHistoryAction } from 'entities/search-history'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { INDENTS } from 'shared/ui/theme'
import { type SearchGroup } from '../lib/searchGroup'
import { MIN_RESULTS_VIEW_LENGTH } from '../lib/searchThresholds'
import { usePagedSearch } from '../lib/usePagedSearch'
import { useResetSubmittedOnEmptyQuery } from '../lib/useResetSubmittedOnEmptyQuery'
import { useResultsTransition } from '../lib/useResultsTransition'
import { useSearchResultActions } from '../lib/useSearchResultActions'
import { useSearchSubmit } from '../lib/useSearchSubmit'
import { submittedSearchQueryAtom } from '../model/searchSession'
import { SearchChrome } from './SearchChrome'
import { SearchMorphBlock } from './SearchMorphBlock'
import { SearchPageContent } from './SearchPageContent'
import { SearchPageField } from './SearchPageField'
import { SEARCH_SCOPE_LABELS, type SearchScope } from './searchScopeLabels'
import { SearchSuggestionsBlock } from './SearchSuggestionsBlock'

const toSearchGroup = (key: string): SearchGroup => {
  if (key === 'playlists') return 'playlists'
  if (key === 'preachers') return 'preachers'

  return 'sermons'
}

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
  const [scope, setScope] = useState<SearchScope>('listen')
  const [group, setGroup] = useState<SearchGroup>('sermons')
  const [isFieldFocused, setIsFieldFocused] = useState(false)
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

  // The title folds off the query threshold; the scope ⇄ group slot folds off
  // the submitted pose. Two independent clocks keep the drivers separate.
  const { isSettled, titleStyle } = useResultsTransition(showResults)
  const { categoriesStyle, scopeStyle } = useResultsTransition(isSubmitted)
  const showSuggestions =
    isFieldFocused && query.trim() !== '' && !isSubmitted && scope === 'listen'

  return (
    <View style={styles.container}>
      <SearchChrome titleStyle={titleStyle} isHidden={showResults && isSettled} />
      <SearchPageField
        onSubmit={handleSubmit}
        isSubmitted={isSubmitted}
        onFocusChange={setIsFieldFocused}
        contextLabel={SEARCH_SCOPE_LABELS[scope]}
      />
      <SearchMorphBlock
        group={group}
        scope={scope}
        scopeStyle={scopeStyle}
        isExpanded={isSubmitted}
        categoriesStyle={categoriesStyle}
        onChangeGroup={handleGroupChange}
        onChangeScope={handleScopeChange}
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
        onRemoveFromSearchHistory={handleRemoveFromSearchHistory}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // Small breathing room below the top safe-area inset, which the screen
    // wrapper already applies.
    paddingTop: INDENTS.low,
  },
})

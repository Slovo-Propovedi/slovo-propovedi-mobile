import { useAtom } from '@reatom/npm-react'
import { StyleSheet, View } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { ROW_HORIZONTAL_MARGIN } from 'entities/track-list'
import { INDENTS } from 'shared/ui/theme'
import { useSearchListWiring } from '../lib/useSearchListWiring'
import { useSearchPageState } from '../lib/useSearchPageState'
import { useSearchResultActions } from '../lib/useSearchResultActions'
import { SearchChrome } from './SearchChrome'
import { SearchListRegion } from './SearchListRegion'
import { SearchMorphBlock } from './SearchMorphBlock'
import { SearchPageContent } from './SearchPageContent'
import { SearchPageField } from './SearchPageField'
import { SEARCH_SCOPE_LABELS } from './searchScopeLabels'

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
  const [isPlayerExpanded] = useAtom(isPlayerExpandedAtom)
  const { handlePreacherPress, handleRemoveFromSearchHistory, handleSermonPress } =
    useSearchResultActions({ onPreacherPress, onSermonPress })
  const page = useSearchPageState({ onFirstSermonChange })
  const rowGutter = page.isWide ? INDENTS.high : ROW_HORIZONTAL_MARGIN
  const {
    containerProps,
    getSuggestionRowFocus,
    isListFocusWithin,
    listFocusModel,
    listViewport,
    resultFocus,
  } = useSearchListWiring({
    group: page.group,
    isListenScope: page.scope === 'listen',
    paged: page.paged,
    query: page.query,
    showResults: page.showResults,
    showSuggestions: page.showSuggestions,
  })

  return (
    <View style={styles.container}>
      {page.isWide ? null : (
        <SearchChrome titleStyle={page.titleStyle} isHidden={page.showResults && page.isSettled} />
      )}
      <SearchPageField
        onSubmit={page.handleSubmit}
        isSubmitted={page.isSubmitted}
        scopeControls={page.scopeControls}
        contextLabel={SEARCH_SCOPE_LABELS[page.scope]}
      />
      <SearchMorphBlock
        group={page.group}
        scope={page.scope}
        showScopeRow={!page.isWide}
        scopeStyle={page.scopeStyle}
        isExpanded={page.isSubmitted}
        categoriesStyle={page.categoriesStyle}
        categoriesInset={page.categoriesInset}
        onChangeGroup={page.handleGroupChange}
        onChangeScope={page.handleScopeChange}
      />
      <SearchListRegion
        query={page.query}
        scope={page.scope}
        rowGutter={rowGutter}
        bindings={containerProps}
        listViewport={listViewport}
        showResults={page.showResults}
        listFocusModel={listFocusModel}
        isPlayerExpanded={isPlayerExpanded}
        getRowFocus={getSuggestionRowFocus}
        isListFocusWithin={isListFocusWithin}
        showSuggestions={page.showSuggestions}
      >
        <SearchPageContent
          group={page.group}
          paged={page.paged}
          query={page.query}
          scope={page.scope}
          rowGutter={rowGutter}
          resultsFocus={resultFocus}
          showResults={page.showResults}
          onAddToPlaylist={onAddToPlaylist}
          onPlaylistPress={onPlaylistPress}
          onSermonPress={handleSermonPress}
          onPreacherPress={handlePreacherPress}
          onRemoveFromSearchHistory={handleRemoveFromSearchHistory}
        />
      </SearchListRegion>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: INDENTS.low,
  },
})

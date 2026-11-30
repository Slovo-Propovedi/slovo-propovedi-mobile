import { Fragment } from 'react'
import { StyleSheet, View } from 'react-native'
import { SearchResultsRow, SearchRowSeparator } from 'features/sermon-search'
import { type SearchHistoryEntry } from 'entities/search-history'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { ROW_COVER_ALIGNMENT_PADDING } from './rowCoverAlignment'

/**
 * The stored-search rows with their separators. The block carries the edge
 * alignment padding, so the covers meet the search field's left edge while the
 * section header above keeps its own margin.
 * @param root0 - Rows props.
 * @param root0.entries - Stored search entries, newest first.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist flow.
 * @param root0.onPress - Plays a stored sermon.
 * @param root0.removeHandlers - Stable per-sermon history removers.
 * @returns The aligned rows block.
 */
export const RecentSearchesRows = ({
  entries,
  onAddToPlaylist,
  onPress,
  removeHandlers,
}: {
  entries: SearchHistoryEntry[]
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onPress: (sermon: SermonData) => void
  removeHandlers: Map<string, () => void>
}) => (
  <View style={styles.rows} testID='recent-searches-rows'>
    {entries.map(entry => (
      <Fragment key={entry.sermon.id}>
        <SearchResultsRow
          inHistory={false}
          onPress={onPress}
          sermon={entry.sermon}
          onAddToPlaylist={onAddToPlaylist}
          onRemoveFromSearchHistory={removeHandlers.get(entry.sermon.id)}
        />
        <SearchRowSeparator />
      </Fragment>
    ))}
  </View>
)

const styles = StyleSheet.create({
  rows: {
    paddingHorizontal: ROW_COVER_ALIGNMENT_PADDING,
  },
})

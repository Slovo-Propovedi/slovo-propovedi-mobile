import { Fragment } from 'react'
import { StyleSheet, View } from 'react-native'
import { SearchResultsRow, SearchRowSeparator } from 'features/sermon-search'
import { type SearchHistoryEntry } from 'entities/search-history'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { useTheme } from 'shared/ui/theme'

/**
 * The stored-search rows with their separators. Rows carry their own gutter
 * margin; the block only rules the hairline between the section header and the
 * first row.
 * @param root0 - Rows props.
 * @param root0.entries - Stored search entries, newest first.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist flow.
 * @param root0.onPress - Plays a stored sermon.
 * @param root0.removeHandlers - Stable per-sermon history removers.
 * @returns The ruled rows block.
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
}) => {
  const { currentTheme } = useTheme()

  return (
    <View
      testID='recent-searches-rows'
      style={{
        borderTopColor: currentTheme.surface,
        borderTopWidth: StyleSheet.hairlineWidth,
      }}
    >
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
}

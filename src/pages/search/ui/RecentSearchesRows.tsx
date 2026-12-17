import { Fragment } from 'react'
import { StyleSheet, View } from 'react-native'
import { SearchResultsRow, SearchRowSeparator } from 'features/sermon-search'
import { type SearchHistoryEntry } from 'entities/search-history'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { useTheme } from 'shared/ui/theme'
import { useRecentSearchesFocus } from '../lib/useRecentSearchesFocus'

/**
 * The stored-search rows with their separators. Rows carry their own gutter
 * margin; the block rules the hairline under the section header and between
 * rows, leaving the final row unruled.
 * @param root0 - Rows props.
 * @param root0.entries - Stored search entries, newest first.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist flow.
 * @param root0.onPress - Plays a stored sermon.
 * @param root0.removeHandlers - Stable per-sermon history removers.
 * @param root0.rowGutter - Horizontal row gutter aligned with the field magnifier.
 * @returns The ruled rows block.
 */
export const RecentSearchesRows = ({
  entries,
  onAddToPlaylist,
  onPress,
  removeHandlers,
  rowGutter,
}: {
  entries: SearchHistoryEntry[]
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onPress: (sermon: SermonData) => void
  removeHandlers: Map<string, () => void>
  rowGutter?: number
}) => {
  const { currentTheme } = useTheme()
  const { containerProps, getRowFocus } = useRecentSearchesFocus(entries.length)

  return (
    <View
      testID='recent-searches-rows'
      {...containerProps}
      style={{
        borderTopColor: currentTheme.surface,
        borderTopWidth: StyleSheet.hairlineWidth,
      }}
    >
      {entries.map((entry, index) => (
        <Fragment key={entry.sermon.id}>
          <SearchResultsRow
            inHistory={false}
            onPress={onPress}
            sermon={entry.sermon}
            rowGutter={rowGutter}
            listFocus={getRowFocus(index)}
            onAddToPlaylist={onAddToPlaylist}
            onRemoveFromSearchHistory={removeHandlers.get(entry.sermon.id)}
          />
          {index < entries.length - 1 && <SearchRowSeparator rowGutter={rowGutter} />}
        </Fragment>
      ))}
    </View>
  )
}

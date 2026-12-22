import { memo, type NamedExoticComponent, type ReactElement } from 'react'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { SermonSearchRow } from './SermonSearchRow'

/**
 * Thin memo wrapper around SermonSearchRow that stabilizes onPress.
 * The parent passes a useCallback-stable `handlePress(sermon)`,
 * and this component bridges it to the row's `onPress: () => void`.
 * Re-renders only when sermon / onPress / history-derived props change.
 */
export const SearchResultsRow: NamedExoticComponent<{
  favoriteButtonWrapper?: (button: ReactElement) => ReactElement
  inHistory: boolean
  listFocus?: ListFocusGate
  menuButtonWrapper?: (button: ReactElement) => ReactElement
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onPress: (sermon: SermonData) => void
  onRemoveFromSearchHistory?: () => void
  progress?: number
  rowGutter?: number
  sermon: SermonData
}> = memo(
  ({
    favoriteButtonWrapper,
    inHistory,
    listFocus,
    menuButtonWrapper,
    onAddToPlaylist,
    onPress,
    onRemoveFromSearchHistory,
    progress,
    rowGutter,
    sermon,
  }) => (
    <SermonSearchRow
      sermon={sermon}
      progress={progress}
      inHistory={inHistory}
      listFocus={listFocus}
      rowGutter={rowGutter}
      onPress={() => onPress(sermon)}
      onAddToPlaylist={onAddToPlaylist}
      menuButtonWrapper={menuButtonWrapper}
      favoriteButtonWrapper={favoriteButtonWrapper}
      onRemoveFromSearchHistory={onRemoveFromSearchHistory}
    />
  ),
)

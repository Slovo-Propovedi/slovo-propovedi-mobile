import { type ReactElement } from 'react'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { type PreacherPressTarget } from 'shared/routing'
import { type PagedSearch } from '../lib/pagedGroup'
import { type SearchGroup } from '../lib/searchGroup'

export interface SearchResultsListProps {
  group: SearchGroup
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  onPlaylistPress: (playlist: PlaylistData) => void
  onPreacherPress: (target: PreacherPressTarget) => void
  onRemoveFromSearchHistory: (sermonId: string) => void
  onSermonPress: (sermon: SermonData) => void
  paged: PagedSearch
  query: string
  rowGutter?: number
  wrapFavoriteButton?: (button: ReactElement) => ReactElement
  wrapFirstRow?: (row: ReactElement) => ReactElement
  wrapMenuButton?: (button: ReactElement) => ReactElement
}

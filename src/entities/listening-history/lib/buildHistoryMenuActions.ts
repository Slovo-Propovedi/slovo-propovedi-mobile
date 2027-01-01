import { type PlaylistData } from 'entities/playlist/@x/listening-history'
import { type AudioPlayerData } from 'entities/sermon/@x/listening-history'
import { type MenuActionItem } from 'entities/track-list/@x/listening-history'
import { ctx } from 'shared/lib/reatom-ctx'
import { markSermonListenedAction } from './markSermonListened'
import { removeHistoryEntryAction } from './removeHistoryEntry'

interface BuildHistoryMenuActionsParams {
  inHistory: boolean
  /** Completion flag — honored only when `inHistory === true`. */
  isCompleted: boolean
  /** Opens the add-to-playlist modal for the row's sermon. */
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  /** Removes the row's sermon from the local search history (search UI only). */
  onRemoveFromSearchHistory?: () => void
  playlist?: PlaylistData
  sermon: AudioPlayerData
}

const ADD_TO_PLAYLIST_TEXT = 'Добавить в плейлист'
const ADD_TO_PLAYLIST_TILE_LABEL = 'Добавить'

export const buildHistoryMenuActions = ({
  inHistory,
  isCompleted,
  onAddToPlaylist,
  onRemoveFromSearchHistory,
  playlist,
  sermon,
}: BuildHistoryMenuActionsParams): MenuActionItem[] => {
  // Invariant: completion without a history entry is an impossible state by
  // design — only an in-history row can be marked completed.
  const completed = inHistory && isCompleted

  const actions: MenuActionItem[] = []

  if (onAddToPlaylist)
    actions.push({
      icon: 'add-circle',
      onPress: () => onAddToPlaylist(sermon),
      primaryLabel: ADD_TO_PLAYLIST_TILE_LABEL,
      section: 'playlist',
      text: ADD_TO_PLAYLIST_TEXT,
    })

  if (!completed)
    actions.push({
      icon: 'checkmark-done',
      onPress: () => void markSermonListenedAction(ctx, sermon, playlist),
      section: 'history',
      text: 'Пометить прослушанной',
    })

  if (inHistory)
    actions.push({
      icon: 'time-outline',
      onPress: () => void removeHistoryEntryAction(ctx, sermon.id),
      section: 'history',
      text: 'Удалить из истории',
    })

  if (onRemoveFromSearchHistory)
    actions.push({
      icon: 'search-outline',
      onPress: onRemoveFromSearchHistory,
      section: 'history',
      text: 'Удалить из истории поиска',
    })

  return actions
}

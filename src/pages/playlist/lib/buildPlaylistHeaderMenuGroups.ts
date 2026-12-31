import { type MenuActionItem } from 'entities/track-list'

const ADD_ALL_TO_PLAYLIST_TEXT = 'Добавить все проповеди в плейлист'
const PUBLISH_TEXT = 'Добавить в глобальные'
const ADD_ALL_TO_OFFLINE_TEXT = 'Добавить все в офлайн'
const ALL_CACHED_TEXT = 'Плейлист в офлайне'
const STOP_CACHING_TEXT = 'Остановить добавление в офлайн'
const CLEAR_CACHE_TEXT = 'Удалить из офлайн все'
const MARK_ALL_TEXT = 'Пометить все прослушанными'
const REMOVE_HISTORY_TEXT = 'Удалить проповеди из истории'
const CLEAR_PLAYLIST_TEXT = 'Очистить плейлист'
const DELETE_PLAYLIST_TEXT = 'Удалить плейлист'
const MATERIAL_ICONS = 'material-community' as const

interface PlaylistHeaderMenuGroupInput {
  allCached: boolean
  canClear: boolean
  canDelete: boolean
  canMarkAll: boolean
  canPublish: boolean
  canRemoveFromHistory: boolean
  isAddAllToOfflineDisabled: boolean
  isCaching: boolean
  isClearCacheDisabled?: boolean
  isOfflineItemsVisible?: boolean
  onAddAllToOffline: () => void
  onAddAllToPlaylist?: () => void
  onClear: () => void
  onClearCache: () => void
  onDelete: () => void
  onMarkAll: () => void
  onPublish: () => void
  onRemoveFromHistory: () => void
  onStopCaching: () => void
}

/**
 * Groups of the playlist header menu: batch actions, offline cache, history,
 * then the destructive group last. Empty groups are dropped.
 * @param input - Menu flags and handlers.
 * @returns Non-empty menu groups in display order.
 */
export const buildPlaylistHeaderMenuGroups = (
  input: PlaylistHeaderMenuGroupInput,
): MenuActionItem[][] => {
  const batchItems: MenuActionItem[] = []
  if (input.onAddAllToPlaylist)
    batchItems.push({
      icon: 'add-circle',
      onboardingTargetId: 'playlist.menu-add-all',
      onPress: input.onAddAllToPlaylist,
      text: ADD_ALL_TO_PLAYLIST_TEXT,
    })
  if (input.canPublish)
    batchItems.push({
      icon: 'globe-outline',
      onboardingTargetId: 'playlist.menu-publish',
      onPress: input.onPublish,
      text: PUBLISH_TEXT,
    })

  const offlineItems: MenuActionItem[] = []
  if (input.isOfflineItemsVisible ?? true) {
    offlineItems.push(
      input.isCaching
        ? {
            icon: 'stop-circle-outline',
            iconFamily: MATERIAL_ICONS,
            onboardingTargetId: 'playlist.menu-offline-add',
            onPress: input.onStopCaching,
            text: STOP_CACHING_TEXT,
          }
        : {
            disabled: input.isAddAllToOfflineDisabled,
            icon: input.allCached ? 'check-circle-outline' : 'cloud-download',
            iconFamily: MATERIAL_ICONS,
            onboardingTargetId: 'playlist.menu-offline-add',
            onPress: input.onAddAllToOffline,
            text: input.allCached ? ALL_CACHED_TEXT : ADD_ALL_TO_OFFLINE_TEXT,
          },
    )
    offlineItems.push({
      disabled: input.isClearCacheDisabled ?? false,
      icon: 'cloud-off-outline',
      iconFamily: MATERIAL_ICONS,
      onboardingTargetId: 'playlist.menu-offline-remove',
      onPress: input.onClearCache,
      text: CLEAR_CACHE_TEXT,
    })
  }

  const historyItems: MenuActionItem[] = []
  if (input.canMarkAll)
    historyItems.push({
      icon: 'checkmark-done',
      onboardingTargetId: 'playlist.menu-history-mark',
      onPress: input.onMarkAll,
      text: MARK_ALL_TEXT,
    })
  if (input.canRemoveFromHistory)
    historyItems.push({
      icon: 'time-outline',
      onboardingTargetId: 'playlist.menu-history-remove',
      onPress: input.onRemoveFromHistory,
      text: REMOVE_HISTORY_TEXT,
    })

  const destructiveItems: MenuActionItem[] = []
  if (input.canClear)
    destructiveItems.push({
      icon: 'playlist-remove',
      iconFamily: MATERIAL_ICONS,
      onboardingTargetId: 'playlist.menu-clear',
      onPress: input.onClear,
      text: CLEAR_PLAYLIST_TEXT,
    })
  if (input.canDelete)
    destructiveItems.push({
      icon: 'trash-outline',
      onboardingTargetId: 'playlist.menu-delete',
      onPress: input.onDelete,
      text: DELETE_PLAYLIST_TEXT,
    })

  return [batchItems, offlineItems, historyItems, destructiveItems].filter(
    group => group.length > 0,
  )
}

import { type MenuItem } from 'shared/ui/menu'
import { type TrackCacheVisualState } from './trackCacheState'

export interface CacheActionItem {
  icon?: Extract<MenuItem, { iconFamily?: 'ionicons' }>['icon']
  primaryLabel?: string
  text: string
}

const CACHE_ACTION_ITEMS: Record<Exclude<TrackCacheVisualState, 'playing'>, CacheActionItem> = {
  cached: { icon: 'cloud-offline-outline', primaryLabel: 'Из офлайна', text: 'Удалить из офлайн' },
  cloud: { icon: 'cloud-download', primaryLabel: 'В офлайн', text: 'Добавить в офлайн' },
  downloading: { text: 'Остановить добавление в офлайн' },
  queued: { text: 'Убрать из очереди' },
}

/**
 * Resolves the cache action copy for a row's visual state.
 * @param visualState - Row cache state; 'playing' collapses to the cached detail.
 * @param isCached - Cache flag deciding add vs remove while a track is playing.
 */
export const getCacheActionItem = (
  visualState: TrackCacheVisualState,
  isCached: boolean,
): CacheActionItem => {
  // The resolver collapses a playing track to 'playing' regardless of cache
  // status; the menu still needs the cached detail to pick add vs remove.
  if (visualState === 'playing')
    return isCached ? CACHE_ACTION_ITEMS.cached : CACHE_ACTION_ITEMS.cloud

  return CACHE_ACTION_ITEMS[visualState]
}

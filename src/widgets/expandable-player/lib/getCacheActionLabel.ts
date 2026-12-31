import { type Ionicons } from '@expo/vector-icons'
import { type ComponentProps } from 'react'
import { type TrackCacheVisualState } from 'entities/offline-cache'

type CacheState = Exclude<TrackCacheVisualState, 'playing'>

const ADD_TO_OFFLINE_TEXT = 'Добавить в офлайн'
const REMOVE_CACHE_TEXT = 'Удалить из офлайн'
const STOP_CACHING_TEXT = 'Остановить добавление в офлайн'
const REMOVE_FROM_QUEUE_TEXT = 'Убрать из очереди'

const OFFLINE_ACTION_LABELS: Record<CacheState, string> = {
  cached: REMOVE_CACHE_TEXT,
  cloud: ADD_TO_OFFLINE_TEXT,
  downloading: STOP_CACHING_TEXT,
  queued: REMOVE_FROM_QUEUE_TEXT,
}

const OFFLINE_ACTION_ICONS: Record<CacheState, ComponentProps<typeof Ionicons>['name']> = {
  cached: 'cloud-offline-outline',
  cloud: 'cloud-download-outline',
  downloading: 'stop-circle-outline',
  queued: 'close-circle-outline',
}

// The offline row's copy depends on the cache state; a playing track still shows
// the cached/uncached action, so it is resolved from `isCached` instead of the map.
const resolveCacheState = (visualState: TrackCacheVisualState, isCached: boolean): CacheState =>
  visualState === 'playing' ? (isCached ? 'cached' : 'cloud') : visualState

export const getCacheActionLabel = (
  visualState: TrackCacheVisualState,
  isCached: boolean,
): string => OFFLINE_ACTION_LABELS[resolveCacheState(visualState, isCached)]

export const getCacheActionIcon = (
  visualState: TrackCacheVisualState,
  isCached: boolean,
): ComponentProps<typeof Ionicons>['name'] =>
  OFFLINE_ACTION_ICONS[resolveCacheState(visualState, isCached)]

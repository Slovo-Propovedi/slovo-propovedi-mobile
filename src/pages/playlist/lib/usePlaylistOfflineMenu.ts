import { useAtom, useCtx } from '@reatom/npm-react'
import { useCallback, useRef, useState } from 'react'
import { type ViewInstance } from 'react-native'
import {
  activeCacheUrlAtom,
  audioCacheService,
  cacheQueueAtom,
  clearCachedUrls,
  hasInflightCacheDownloads,
  incrementCacheTrigger,
  sermonCachingEnabledAtom,
} from 'entities/offline-cache'
import { isOnlineAtom } from 'shared/model'
import { type AnchorRect } from 'shared/ui/menu'
import { isCachingPlaylistAtom } from '../model'
import { playlistOfflineService, type TrackToCache } from './PlaylistOfflineService'
import { type PlaylistCacheStatus } from './usePlaylistCacheStatus'

/**
 * Offline-menu state shared by the hero button and the header menu.
 *
 * The cache-status sweep is passed in rather than computed here: the screen owns
 * ONE sweep and both consumers read it, instead of every menu mounting its own.
 * @param tracksData - Tracks the menu caches.
 * @param playlistTitle - Title used by offline notifications.
 * @param cacheStatus - Shared cache-status snapshot for those tracks.
 */
export const usePlaylistOfflineMenu = (
  tracksData: TrackToCache[],
  playlistTitle: string,
  cacheStatus: PlaylistCacheStatus,
) => {
  const ctx = useCtx()
  const [isOnline] = useAtom(isOnlineAtom)
  const [isSermonCachingEnabled] = useAtom(sermonCachingEnabledAtom)
  const [isCaching] = useAtom(isCachingPlaylistAtom)
  const [queue] = useAtom(cacheQueueAtom)
  const [activeUrl] = useAtom(activeCacheUrlAtom)
  const [cacheDialogVisible, setCacheDialogVisible] = useState(false)
  const [clearDialogVisible, setClearDialogVisible] = useState(false)
  const [menuVisible, setMenuVisible] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<AnchorRect | null>(null)
  const buttonRef = useRef<ViewInstance>(null)
  const menuButtonRef = useRef<null | ViewInstance>(null)

  const { allCached, cachedCount } = cacheStatus
  // Caching off in settings: the queue is inert and the cache was cleared, so
  // the whole add/stop/clear block is meaningless — it is hidden, not disabled.
  const isOfflineItemsVisible = isSermonCachingEnabled
  // An empty playlist has nothing to cache — the action is inert, so disable it
  // instead of opening a dialog that would no-op.
  const isEmpty = tracksData.length === 0
  const isAddAllToOfflineDisabled = allCached || !isOnline || isEmpty
  const isQueueNonEmpty = Object.keys(queue).length > 0
  const isClearCacheDisabled = cachedCount === 0 || isQueueNonEmpty || activeUrl !== null

  const handleAddAllToOfflineConfirm = useCallback(() => {
    setCacheDialogVisible(false)
    void playlistOfflineService.addPlaylistToOffline(ctx, tracksData, playlistTitle)
  }, [ctx, playlistTitle, tracksData])

  const handleClearCacheConfirm = useCallback(async () => {
    setClearDialogVisible(false)
    // Press-time belt-and-suspenders on a destructive op: the reactive source
    // (activeCacheUrlAtom + cacheQueueAtom) drives the disabled state, but the
    // imperative getter re-checks any inflight download at the moment of clear.
    if (hasInflightCacheDownloads()) return
    try {
      await audioCacheService.clearCache()
      clearCachedUrls(ctx)
      incrementCacheTrigger(ctx)
    } catch (error) {
      console.error('[PlaylistHeaderMenu] Error clearing cache:', error)
    }
  }, [ctx])

  const handleStopCaching = useCallback(() => {
    playlistOfflineService.cancelPlaylistOfflineAdd(ctx)
  }, [ctx])

  const handleOpenMenu = useCallback(() => {
    buttonRef.current?.measureInWindow((x: number, y: number, width: number, height: number) => {
      setMenuAnchor({ height, width, x, y })
      setMenuVisible(true)
    })
  }, [])

  const handleAddAllToOfflineOption = useCallback(() => {
    setMenuVisible(false)
    setCacheDialogVisible(true)
  }, [])

  const handleClearCacheOption = useCallback(() => {
    setMenuVisible(false)
    // Press-time belt-and-suspenders (see handleClearCacheConfirm).
    if (hasInflightCacheDownloads()) return
    setClearDialogVisible(true)
  }, [])

  return {
    allCached,
    buttonRef,
    cachedCount,
    cacheDialogVisible,
    clearDialogVisible,
    handleAddAllToOfflineConfirm,
    handleAddAllToOfflineOption,
    handleClearCacheConfirm,
    handleClearCacheOption,
    handleOpenMenu,
    handleStopCaching,
    isAddAllToOfflineDisabled,
    isCaching,
    isClearCacheDisabled,
    isOfflineItemsVisible,
    menuAnchor,
    menuButtonRef,
    menuVisible,
    setCacheDialogVisible,
    setClearDialogVisible,
    setMenuVisible,
  }
}

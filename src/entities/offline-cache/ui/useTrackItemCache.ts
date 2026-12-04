import { useAtom, useCtx } from '@reatom/npm-react'
import { useCallback, useRef, useSyncExternalStore } from 'react'
import { isOnlineAtom } from 'shared/model'
import { cacheQueueAtom } from '../lib/cacheQueueState'
import {
  resolveCacheState,
  type ResolveCacheStateInput,
  type TrackCacheVisualState,
} from '../lib/resolveCacheState'
import { sermonCachingEnabledAtom } from '../lib/sermonCachingSetting'
import { toggleTrackCache } from '../lib/toggleTrackCache'
import { useIsCached } from '../lib/useIsCached'
import { incrementCacheTrigger, playlistDownloadProgressAtom } from '../model'

/**
 * Owns the per-row cache/download state of a track: cached/queued/downloading
 * (from the shared per-URL queue and progress atoms) plus the offline toggle.
 * @param audioUrl - Track audio URL; falsy URLs resolve to the idle state.
 * @param externalCacheTrigger - Extra trigger such as batch caching that forces a cache re-check.
 */
export const useTrackItemCache = (
  audioUrl: null | string | undefined,
  externalCacheTrigger?: number,
) => {
  const ctx = useCtx()
  const [isOnline] = useAtom(isOnlineAtom)
  const [isSermonCachingEnabled] = useAtom(sermonCachingEnabledAtom)
  const internalCacheTriggerRef = useRef(0)
  const prevIsDownloadingRef = useRef(false)

  // Narrow per-URL progress subscription (primitive snapshot keeps unrelated rows from re-rendering).
  const subscribeProgress = useCallback(
    (onStoreChange: () => void) =>
      audioUrl ? ctx.subscribe(playlistDownloadProgressAtom, onStoreChange) : () => undefined,
    [ctx, audioUrl],
  )
  const getProgress = useCallback(
    () => (audioUrl ? (ctx.get(playlistDownloadProgressAtom)[audioUrl] ?? -1) : -1),
    [ctx, audioUrl],
  )
  const progressValue = useSyncExternalStore(subscribeProgress, getProgress)
  const effectiveProgress = progressValue
  const isDownloadingByProgress = effectiveProgress >= 0 && effectiveProgress < 1

  // eslint-disable-next-line react-hooks/refs -- intentional: read ref during render to detect download completion transition
  const wasThisAudioDownloading = prevIsDownloadingRef.current
  // eslint-disable-next-line react-hooks/refs -- intentional: detect download completion during render to trigger immediate cache re-check
  if (wasThisAudioDownloading && !isDownloadingByProgress) internalCacheTriggerRef.current += 1
  // eslint-disable-next-line react-hooks/refs -- intentional: track download state transition during render
  prevIsDownloadingRef.current = isDownloadingByProgress

  // eslint-disable-next-line react-hooks/refs -- intentional: read ref-trigger counter during render for cache key
  const internalCacheTrigger = internalCacheTriggerRef.current
  const isCached = useIsCached(audioUrl ?? null, internalCacheTrigger + (externalCacheTrigger ?? 0))

  // Queue subscription: the clock disappears when the runner starts the download.
  const url = audioUrl ?? null
  const subscribeQueued = useCallback(
    (onStoreChange: () => void) =>
      url ? ctx.subscribe(cacheQueueAtom, onStoreChange) : () => undefined,
    [ctx, url],
  )
  const getIsQueued = useCallback(
    () => (url ? Object.hasOwn(ctx.get(cacheQueueAtom), url) : false),
    [ctx, url],
  )
  const isQueued = useSyncExternalStore(subscribeQueued, getIsQueued)

  const handleCacheChanged = () => {
    internalCacheTriggerRef.current += 1
    incrementCacheTrigger(ctx)
  }

  const toggleCache = () =>
    toggleTrackCache({
      audioUrl,
      ctx,
      isCached,
      isDownloading: isDownloadingByProgress,
      isOnline,
      isQueued,
      isSermonCachingEnabled,
      onCacheChanged: handleCacheChanged,
    })

  // isCacheDisabled: stop/remove-from-queue items must be ENABLED; only the
  // cloud branch (starting a download while offline) is disabled. Caching off
  // in settings disables every branch — the row must not offer a download the
  // queue would refuse anyway.
  const isCacheDisabled =
    !isSermonCachingEnabled || (!isOnline && !isCached && !isDownloadingByProgress && !isQueued)

  const stateInput: ResolveCacheStateInput = {
    isCached,
    isDownloading: isDownloadingByProgress,
    isPlaying: false,
    isQueued,
  }
  // Caching off: no cached/downloading/queued indicator survives the row.
  const visualState: TrackCacheVisualState = isSermonCachingEnabled
    ? resolveCacheState(stateInput)
    : 'cloud'

  return {
    isCached,
    isCacheDisabled,
    isDownloading: isDownloadingByProgress,
    isQueued,
    isSermonCachingEnabled,
    progressValue: effectiveProgress,
    toggleCache,
    visualState,
  }
}

import { useCtx } from '@reatom/npm-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { audioCacheService, cachedUrlsAtom } from 'entities/offline-cache'
import { isNonNullable } from 'shared/lib/utils/isNonNullable'
import { type TrackToCache } from './PlaylistOfflineService'

const STATUS_REFRESH_DEBOUNCE_MS = 250

export interface PlaylistCacheStatus {
  allCached: boolean
  cachedCount: number
  totalCount: number
}

export const usePlaylistCacheStatus = (
  tracks: TrackToCache[],
  cacheTrigger?: number,
): PlaylistCacheStatus => {
  const ctx = useCtx()
  const [fsResults, setFsResults] = useState<Record<string, boolean>>({})
  const [overlay, setOverlay] = useState<Record<string, boolean>>({})
  const lastSweepRef = useRef<{ tracks: TrackToCache[]; trigger?: number } | null>(null)

  // Parse: keep only tracks with audio URLs
  const tracksWithUrls = useMemo(
    () =>
      tracks.filter((track): track is { audioUrl: string } & TrackToCache =>
        isNonNullable(track.audioUrl),
      ),
    [tracks],
  )

  useEffect(() => {
    if (tracksWithUrls.length === 0) return

    const previous = lastSweepRef.current
    const isSameTracks = previous?.tracks === tracksWithUrls
    // Already checked for this exact track set and trigger: a tab-return effect
    // wave must not reschedule the whole N-track FileSystem sweep.
    if (isSameTracks && previous?.trigger === cacheTrigger) return

    let isCancelled = false
    let isCompleted = false
    let timer: null | ReturnType<typeof setTimeout> = null

    const checkCacheStatus = async () => {
      const results = await Promise.all(
        tracksWithUrls.map(async track => ({
          cached: await audioCacheService.isCached(track.audioUrl),
          url: track.audioUrl,
        })),
      )
      if (isCancelled) return

      lastSweepRef.current = { tracks: tracksWithUrls, trigger: cacheTrigger }
      isCompleted = true
      setFsResults(prev => {
        const next = { ...prev }
        for (const { cached, url } of results) next[url] = cached
        return next
      })
    }

    // The first check for a given track set runs immediately (the playlist menu
    // depends on it); later trigger-driven re-checks are debounced so a burst of
    // cache triggers collapses into one status refresh.
    if (isSameTracks) timer = setTimeout(() => void checkCacheStatus(), STATUS_REFRESH_DEBOUNCE_MS)
    else void checkCacheStatus()

    return () => {
      isCancelled = true
      if (timer !== null) clearTimeout(timer)
      if (!isCompleted) lastSweepRef.current = null
    }
  }, [tracksWithUrls, cacheTrigger])

  // Narrow overlay subscription: a registry write updates counts reactively
  // WITHOUT a cacheUpdateTriggerAtom increment (no debounced FS rescan needed).
  useEffect(() => {
    const readOverlay = () => {
      const urls = ctx.get(cachedUrlsAtom)
      setOverlay(prev => {
        const changed = tracksWithUrls.some(
          track => Boolean(urls[track.audioUrl]) !== Boolean(prev[track.audioUrl]),
        )
        if (!changed) return prev
        const next: Record<string, boolean> = {}
        for (const track of tracksWithUrls) if (urls[track.audioUrl]) next[track.audioUrl] = true

        return next
      })
    }
    readOverlay()
    return ctx.subscribe(cachedUrlsAtom, readOverlay)
  }, [ctx, tracksWithUrls])

  // One memo owns the whole snapshot so consumers keep a stable identity across
  // renders (the header `setOptions` effect depends on this object).
  return useMemo(() => {
    const totalCount = tracksWithUrls.length
    if (totalCount === 0) return { allCached: false, cachedCount: 0, totalCount }

    let cachedCount = 0
    for (const track of tracksWithUrls)
      if (fsResults[track.audioUrl] || overlay[track.audioUrl]) cachedCount++

    return { allCached: cachedCount === totalCount, cachedCount, totalCount }
  }, [fsResults, overlay, tracksWithUrls])
}

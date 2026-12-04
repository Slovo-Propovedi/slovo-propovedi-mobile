import { useCtx } from '@reatom/npm-react'
import { useEffect, useRef, useState } from 'react'
import { cachedUrlsAtom } from '../model'
import { audioCacheService } from './AudioCacheService'

export const useIsCached = (audioUrl: null | string, cacheTrigger?: number): boolean => {
  const ctx = useCtx()
  const [fsResult, setFsResult] = useState(false)
  const lastCheckRef = useRef<{ trigger?: number; url: string } | null>(null)
  const activeUrlRef = useRef<null | string>(audioUrl)

  useEffect(() => {
    if (!audioUrl) {
      activeUrlRef.current = null
      lastCheckRef.current = null
      return
    }

    activeUrlRef.current = audioUrl
    const previous = lastCheckRef.current
    // Same url and trigger: a tab-return effect wave must not re-stat the file.
    if (previous?.url === audioUrl && previous.trigger === cacheTrigger) return

    let isCancelled = false
    let isCompleted = false

    const checkCache = async () => {
      const cached = await audioCacheService.isCached(audioUrl)
      if (isCancelled) return
      lastCheckRef.current = { trigger: cacheTrigger, url: audioUrl }
      isCompleted = true
      setFsResult(cached)
    }

    void checkCache()

    return () => {
      isCancelled = true
      if (!isCompleted) lastCheckRef.current = null
    }
  }, [audioUrl, cacheTrigger])

  // Narrow overlay subscription: the snapshot is keyed by the URL, so a
  // registry write re-renders ONLY rows whose URL changed. A render for a new
  // URL derives the current hit instead of writing state in an effect.
  const url = audioUrl ?? null
  const [overlaySnapshot, setOverlaySnapshot] = useState(() => ({
    hit: url ? Object.hasOwn(ctx.get(cachedUrlsAtom), url) : false,
    url,
  }))
  useEffect(() => {
    if (!url) return
    // Reatom attaches the listener to the cache read in this effect; without the
    // read the subscription misses later action-driven updates of the registry.
    ctx.get(cachedUrlsAtom)
    const readOverlay = () => {
      const hit = Object.hasOwn(ctx.get(cachedUrlsAtom), url)
      setOverlaySnapshot(prev => (prev.url === url && prev.hit === hit ? prev : { hit, url }))
    }
    return ctx.subscribe(cachedUrlsAtom, readOverlay)
  }, [ctx, url])
  const overlayHit =
    overlaySnapshot.url === url
      ? overlaySnapshot.hit
      : url
        ? Object.hasOwn(ctx.get(cachedUrlsAtom), url)
        : false

  if (!audioUrl) return false
  // eslint-disable-next-line react-hooks/refs -- intentional: check if ref-tracked URL matches current to gate stale cache state
  if (activeUrlRef.current !== audioUrl) return false
  return fsResult || overlayHit
}

import { useCtx } from '@reatom/npm-react'
import { useEffect, useRef, useState } from 'react'
import { cachedUrlsAtom } from '../model'
import { audioCacheService } from './AudioCacheService'

export const useIsCached = (audioUrl: null | string, cacheTrigger?: number): boolean => {
  const ctx = useCtx()
  const [fsResult, setFsResult] = useState(false)
  const [overlayHit, setOverlayHit] = useState(false)
  const lastCheckRef = useRef<{ trigger?: number; url: string } | null>(null)
  const activeUrlRef = useRef<null | string>(null)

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

  // Narrow overlay subscription: manual ctx.subscribe + useState bailout
  // (Object.is) so a registry write re-renders ONLY rows whose url changed.
  const url = audioUrl ?? null
  useEffect(() => {
    const readOverlay = () => {
      const hit = url ? Object.hasOwn(ctx.get(cachedUrlsAtom), url) : false
      setOverlayHit(prev => (prev === hit ? prev : hit))
    }
    readOverlay()
    if (!url) return
    return ctx.subscribe(cachedUrlsAtom, readOverlay)
  }, [ctx, url])

  if (!audioUrl) return false
  // eslint-disable-next-line react-hooks/refs -- intentional: check if ref-tracked URL matches current to gate stale cache state
  if (activeUrlRef.current !== audioUrl) return false
  return fsResult || overlayHit
}

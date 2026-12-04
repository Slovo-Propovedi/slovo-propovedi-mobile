import { useEffect, useState } from 'react'

/**
 * Placeholder lifecycle for a cover: the BlurHash shows until the real image is
 * DISPLAYED, not until the load queue grants a slot — a lazy grant lands
 * synchronously, so gating on it would drop the placeholder before the network
 * phase even starts. Keying the paint by source also resets it when a different
 * image starts loading in place.
 *
 * `onLoad` reports the resource is ready, not that it is on screen: a remembered
 * cover comes from the cache and fires it on the very first commit, before the
 * deferred decode frame. Painting is therefore `onDisplay`; a load-only paint
 * would hide the BlurHash and leave the container grey.
 *
 * Lazy covers with a BlurHash decode it after the first frame: the whole listen
 * screen mounts its sections at once, so decoding them during the opening render
 * would block the first paint with dozens of hashes. Visibility does not wait for
 * that frame — only the decode does. A cover without a hash has nothing to decode,
 * so it skips the deferred frame (and its state update).
 * @param params - Eager flag, viewport proximity, loading source and callbacks.
 * @param params.deferFirstFrame - Whether to defer the placeholder decode one
 * frame (lazy cover with a BlurHash to decode).
 * @param params.eager - Player covers skip the queue and the frame deferral.
 * @param params.isNear - Whether a lazy cover is close enough to load.
 * @param params.onLoaded - Releases the cover queue slot (called on load).
 * @param params.source - Currently loading source; a new source resets the paint.
 */
export const useCoverPaintLifecycle = ({
  deferFirstFrame,
  eager,
  isNear,
  onLoaded,
  source,
}: {
  deferFirstFrame: boolean
  eager: boolean
  isNear: boolean
  onLoaded: () => void
  source: string
}) => {
  const [isFirstFrameDrawn, setIsFirstFrameDrawn] = useState(!deferFirstFrame)
  const [paintedSource, setPaintedSource] = useState<null | string>(null)
  const isPainted = paintedSource === source

  useEffect(() => {
    if (!deferFirstFrame) return

    const frame = requestAnimationFrame(() => setIsFirstFrameDrawn(true))
    return () => cancelAnimationFrame(frame)
  }, [deferFirstFrame])

  const handleLoad = () => onLoaded()
  const handleDisplay = () => setPaintedSource(source)

  // The first frame may only carry the container skeleton; the decode (the
  // expensive part) waits one frame for lazy covers.
  const isPlaceholderVisible = !isPainted && (eager || isNear)
  const decodePlaceholder = isPlaceholderVisible && (eager || isFirstFrameDrawn)

  return { decodePlaceholder, handleDisplay, handleLoad }
}

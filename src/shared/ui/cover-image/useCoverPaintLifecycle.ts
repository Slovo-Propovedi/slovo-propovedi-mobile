import { useEffect, useState } from 'react'

/**
 * Placeholder lifecycle for a cover: the BlurHash shows until the real image
 * PAINTS, not until the load queue grants a slot — a lazy grant lands
 * synchronously, so gating on it would drop the placeholder before the network
 * phase even starts. Keying the paint by source also resets it when a different
 * image starts loading in place.
 *
 * Lazy covers with a BlurHash decode it after the first frame: the whole listen
 * screen mounts its sections at once, so decoding them during the opening render
 * would block the first paint with dozens of hashes. A cover without a hash has
 * nothing to decode, so it skips the deferred frame (and its state update).
 * @param params - Eager flag, viewport proximity, loading source and the
 * cover queue's `loaded` callback.
 * @param params.deferFirstFrame - Whether to defer the placeholder one frame
 * (lazy cover with a BlurHash to decode).
 * @param params.eager - Player covers skip the queue and the frame deferral.
 * @param params.isNear - Whether a lazy cover is close enough to load.
 * @param params.onLoaded - Releases the cover queue slot (called on paint).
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

  const handleLoad = () => {
    setPaintedSource(source)
    onLoaded()
  }

  return {
    handleLoad,
    isPlaceholderVisible: !isPainted && (eager || (isNear && isFirstFrameDrawn)),
  }
}

import { useState } from 'react'

/**
 * Placeholder lifecycle for a cover: the BlurHash shows until the real image is
 * DISPLAYED, not until the load queue grants a slot — a lazy grant lands
 * synchronously, so gating on it would drop the placeholder before the network
 * phase even starts. Keying the paint by source also resets it when a different
 * image starts loading in place.
 *
 * `onLoad` reports the resource is ready, not that it is on screen: a remembered
 * cover comes from the cache and fires it on the very first commit. Painting is
 * therefore `onDisplay`; a load-only paint would hide the BlurHash and leave the
 * container grey.
 *
 * The placeholder decodes in the same commit as the cover — no deferred frame —
 * because a grey skeleton frame before the BlurHash is a visible regression.
 * Repeat scrolls are free thanks to the decode cache; a cover without a hash has
 * nothing to decode and simply keeps the skeleton.
 * @param params - Eager flag, viewport proximity, loading source and callbacks.
 * @param params.eager - Player covers skip the queue and load near the viewport.
 * @param params.isNear - Whether a lazy cover is close enough to load.
 * @param params.onDisplay - Reports that the real image is on screen.
 * @param params.onLoaded - Releases the cover queue slot (called on load).
 * @param params.source - Currently loading source; a new source resets the paint.
 */
export const useCoverPaintLifecycle = ({
  eager,
  isNear,
  onDisplay,
  onLoaded,
  source,
}: {
  eager: boolean
  isNear: boolean
  onDisplay?: () => void
  onLoaded: () => void
  source: string
}) => {
  const [paintedSource, setPaintedSource] = useState<null | string>(null)
  const isPlaceholderVisible = paintedSource !== source && (eager || isNear)

  const handleLoad = () => onLoaded()
  const handleDisplay = () => {
    setPaintedSource(source)
    onDisplay?.()
  }

  return { handleDisplay, handleLoad, isPlaceholderVisible }
}

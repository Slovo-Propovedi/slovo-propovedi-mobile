import { useCallback, useEffect, useRef, useState } from 'react'
import { createSlotQueue } from '../../lib/concurrency/createSlotQueue'

// Covers are large originals (often 1–1.7 MB): loading all of them at once
// starves API requests and the device. At most this many covers load (from the
// network or the disk cache) at the same time; the rest wait their turn.
const MAX_CONCURRENT_COVERS = 5
// A load that never reports back (no onLoad/onError) must not hold its slot
// forever, or the queue would stall.
const SLOT_TIMEOUT_MS = 15_000
// A cover that painted once lives in the memory/disk cache. The slider list
// unmounts off-screen cells while its window settles after a rotation and
// mounts them back; without this memory a remounted card would ask the queue
// for a new slot and paint the skeleton again (the rotation gray flash).
const MAX_REMEMBERED_COVERS = 512
const loadedCovers = new Set<string>()

const coverQueue = createSlotQueue(MAX_CONCURRENT_COVERS)

const rememberLoadedCover = (uri: string) => {
  // Re-insert so the least recently loaded cover is the one evicted.
  loadedCovers.delete(uri)
  loadedCovers.add(uri)
  if (loadedCovers.size <= MAX_REMEMBERED_COVERS) return

  const oldest = loadedCovers.values().next().value
  if (oldest !== undefined) loadedCovers.delete(oldest)
}

/**
 * Waits for a cover-loading slot while `enabled`. Returns whether the image may
 * render, `loaded` to call from `onLoad` (remembers the cover and frees the
 * slot) and `release` to free it from `onError`. The slot is also freed on
 * unmount, when `uri` changes and after a timeout. A uri that already loaded
 * once renders at once on any later mount — it comes from the cache, so it
 * neither waits for the queue nor paints the skeleton again.
 * @param enabled - Whether the cover wants to load (e.g. It is near the viewport).
 * @param uri - Image uri; a new uri waits for a new slot.
 */
export const useCoverLoadSlot = (enabled: boolean, uri: string) => {
  const [grantedUri, setGrantedUri] = useState<null | string>(null)
  const releaseRef = useRef<() => void>(() => {})

  useEffect(() => {
    if (!enabled) return
    if (loadedCovers.has(uri)) return

    let timeoutId: ReturnType<typeof setTimeout> | undefined
    // `request` may grant synchronously, before it returns the release function.
    let releaseSlot = () => {}
    releaseSlot = coverQueue.request(() => {
      setGrantedUri(uri)
      timeoutId = setTimeout(() => releaseSlot(), SLOT_TIMEOUT_MS)
    })
    releaseRef.current = () => {
      clearTimeout(timeoutId)
      releaseSlot()
    }

    return releaseRef.current
  }, [enabled, uri])

  const release = useCallback(() => releaseRef.current(), [])
  const loaded = useCallback(() => {
    rememberLoadedCover(uri)
    releaseRef.current()
  }, [uri])

  // A remembered cover needs no state: it is granted by the cache itself, so the
  // very first render after a remount already shows it (no skeleton frame).
  const isGranted = grantedUri === uri || loadedCovers.has(uri)

  return { isGranted, loaded, release }
}

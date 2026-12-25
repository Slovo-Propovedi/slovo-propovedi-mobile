import { useAtom, useCtx } from '@reatom/npm-react'
import { useEffect, useRef } from 'react'
import { historyAtom, isHistoryLoadedAtom } from 'entities/listening-history'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { getBlurhashPlaceholder } from 'shared/ui'
import { useSplashReleased } from 'shared/ui/splash-screen'
import { buildArtworkPrewarmTargets } from '../lib/buildArtworkPrewarmTargets'

// Two idle frames after the splash release keep the first meaningful paint
// clear: the per-frame batch is small so each rAF callback stays well under a
// frame, and the decode ticks cannot land inside the startup burst.
export const PREWARM_DEFER_FRAMES = 2
export const PREWARM_BATCH_SIZE = 2

/**
 * Fills the shared BlurHash placeholder LRU in the background once startup
 * hydration settles and the splash releases (first meaningful paint done): the
 * current track's cover shapes first, then recent history covers. Work is
 * deferred by {@link PREWARM_DEFER_FRAMES} frames and chunked by
 * {@link PREWARM_BATCH_SIZE} per animation frame, survives context updates,
 * and cancels its pending frame on unmount.
 * @param audio - Current sermon audio, or null before hydration.
 * @param playlist - Current playlist context, or null without one.
 */
export const useArtworkPlaceholderPrewarm = (
  audio: AudioPlayerData | null,
  playlist: null | PlaylistData,
): void => {
  const ctx = useCtx()
  const [isHistoryLoaded] = useAtom(isHistoryLoadedAtom)
  const isSplashReleased = useSplashReleased()
  const startedRef = useRef(false)
  const frameRef = useRef<null | number>(null)

  useEffect(() => {
    if (startedRef.current || !isHistoryLoaded || !isSplashReleased) return

    const history = ctx.get(historyAtom)
    if (audio === null && history.length === 0) return

    const targets = buildArtworkPrewarmTargets({ audio, history, playlist })
    if (targets.length === 0) return

    startedRef.current = true
    let index = 0
    let framesToWait = PREWARM_DEFER_FRAMES

    const step = () => {
      frameRef.current = null

      if (framesToWait > 0) {
        framesToWait -= 1
        frameRef.current = requestAnimationFrame(step)

        return
      }

      const end = Math.min(index + PREWARM_BATCH_SIZE, targets.length)
      for (; index < end; index += 1) {
        const target = targets[index]
        getBlurhashPlaceholder(target.hash, target.aspectRatio)
      }

      if (index < targets.length) frameRef.current = requestAnimationFrame(step)
    }

    frameRef.current = requestAnimationFrame(step)
  }, [audio, ctx, isHistoryLoaded, isSplashReleased, playlist])

  useEffect(
    () => () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    },
    [],
  )
}

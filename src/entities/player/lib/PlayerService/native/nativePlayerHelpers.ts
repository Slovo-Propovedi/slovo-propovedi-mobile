import { ctx } from 'shared/lib/reatom-ctx'
import { reportError } from 'shared/model/error-dialog'
import { isBufferingAtom } from '../../../model'
import { pauseTypeAtom, setPauseTypeAction } from '../../../pauseType'
import { setIsStalledOfflineAction } from '../../stalledOffline'

interface InterruptionCallbacks {
  pause: (pauseType?: 'auto') => Promise<void>
  play: () => Promise<void>
}

const FUSE_WINDOW_MS = 10_000
const FUSE_TRIP_THRESHOLD = 3
const FUSE_RESET_QUIET_MS = 30_000

const FUSE_TRIP_MESSAGE = `Предохранитель авто-resume: слишком частые циклы пауза/возобновление (${FUSE_TRIP_THRESHOLD} за ${FUSE_WINDOW_MS / 1000}с) — обработка прерываний приостановлена до тишины ${FUSE_RESET_QUIET_MS / 1000}с`

// Session-wide telemetry guard: report the fuse trip once, even if it re-trips later.
let fuseReportedThisSession = false

export const createAudioInterruptionHandler = (callbacks: InterruptionCallbacks) => {
  let wasPlayingBeforeInterruption = false
  let cycleTimestamps: number[] = []
  let tripped = false
  let lastEventTime = 0

  const tripFuse = (): void => {
    tripped = true
    wasPlayingBeforeInterruption = false
    void setPauseTypeAction(ctx, null)
    if (fuseReportedThisSession) return
    fuseReportedThisSession = true
    reportError(
      new Error(`pause/resume cycles in window: ${cycleTimestamps.length}`),
      FUSE_TRIP_MESSAGE,
    )
  }

  // The fuse counts completed pause→resume cycles: a cycle is recorded when an
  // auto-resume is dispatched. Pause-only bursts (the engine is already stopped,
  // so there is no loop) never grow the count.
  const runAutoResume = (resume: () => void): void => {
    const now = Date.now()
    cycleTimestamps = cycleTimestamps.filter(ts => now - ts < FUSE_WINDOW_MS)
    cycleTimestamps.push(now)
    resume()
    if (cycleTimestamps.length >= FUSE_TRIP_THRESHOLD) tripFuse()
  }

  // Interruption edges come from playlistStatusHandler playing transitions.
  // Manual pause authority: while pauseType is 'manual', a playing:false edge is
  // never turned into pause('auto') and never arms auto-resume (#80). The marker
  // clears on the next unsuppressed playing:true edge (playback actually resumed,
  // user-initiated or native) so later system interruptions work again. Source-swap
  // and auto-advance transients never emit edges, so they cannot clear it; the
  // swap branch of resumeWithSourceSwap clears pauseType itself after play().
  // The circuit-breaker fuse bounds auto pause/resume cycles; manual user commands
  // do not flow through this handler and therefore bypass the fuse.
  return (isInterrupted: boolean): void => {
    const now = Date.now()
    if (tripped) {
      if (now - lastEventTime < FUSE_RESET_QUIET_MS) {
        lastEventTime = now
        return
      }
      tripped = false
      cycleTimestamps = []
    }
    lastEventTime = now

    if (isInterrupted) {
      // A buffering stall is stream starvation regardless of the NetInfo-reported
      // state — the NetInfo flip lags the buffer underrun (Issue #109). The flag
      // is cleared by queue build chokepoints and consumed by the reconnect heal.
      if (ctx.get(isBufferingAtom)) void setIsStalledOfflineAction(ctx, true)

      if (ctx.get(pauseTypeAtom) === 'manual') {
        wasPlayingBeforeInterruption = false
        return
      }

      wasPlayingBeforeInterruption = true
      void callbacks.pause('auto')
      return
    }

    if (ctx.get(pauseTypeAtom) === 'auto' && wasPlayingBeforeInterruption)
      runAutoResume(() => {
        void callbacks.play()
      })

    wasPlayingBeforeInterruption = false
    void setPauseTypeAction(ctx, null)
  }
}

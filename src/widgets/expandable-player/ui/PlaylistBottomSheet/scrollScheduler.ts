export interface ScrollScheduler {
  clearAll: () => void
  hasPending: () => boolean
  scheduleNudge: (cb: () => void) => void
  scheduleTimer: (cb: () => void, delay: number) => void
}

type PendingId = ReturnType<typeof requestAnimationFrame> | ReturnType<typeof setTimeout>

// Plain-closure scheduler (no React): owns the cancellable ids for the
// two-frame nudge and the timer-based retries of the auto-scroll. Each id
// carries its matching canceller (cancelAnimationFrame vs clearTimeout). On
// web the rAF and timer id namespaces are shared, so a blind dual-cancel
// could hit the wrong handle — today a wrong-namespace cancel is a no-op,
// but don't rely on it.
export const createScrollScheduler = (): ScrollScheduler => {
  const pending = new Map<PendingId, () => void>()

  const trackRaf = (id: ReturnType<typeof requestAnimationFrame>) => {
    pending.set(id, () => cancelAnimationFrame(id))
    return id
  }

  const trackTimer = (id: ReturnType<typeof setTimeout>) => {
    pending.set(id, () => clearTimeout(id))
    return id
  }

  const untrack = (id: PendingId) => {
    pending.delete(id)
  }

  const scheduleNudge = (cb: () => void) => {
    const rafId1 = trackRaf(
      requestAnimationFrame(() => {
        const rafId2 = trackRaf(
          requestAnimationFrame(() => {
            untrack(rafId1)
            untrack(rafId2)
            cb()
          }),
        )
      }),
    )
  }

  const scheduleTimer = (cb: () => void, delay: number) => {
    const id = trackTimer(
      setTimeout(() => {
        untrack(id)
        cb()
      }, delay),
    )
  }

  const clearAll = () => {
    pending.forEach(cancel => cancel())
    pending.clear()
  }

  const hasPending = () => pending.size > 0

  return { clearAll, hasPending, scheduleNudge, scheduleTimer }
}

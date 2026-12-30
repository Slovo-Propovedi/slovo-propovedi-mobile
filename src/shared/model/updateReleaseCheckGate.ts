// TV/projector devices keep the app process alive in the foreground for days,
// so the cold-start release check may never run again. One foreground timer per
// 24h covers that, and skipped (busy) checks do not consume the window.
export const RELEASE_CHECK_PERIOD_MS = 24 * 60 * 60 * 1000

export interface ReleaseForegroundCheckDecisionInput {
  busy: boolean
  dialogVisible: boolean
  lastCheckAt: null | number
  now: number
}

type ReleaseForegroundCheckOutcome = 'busy' | 'run' | 'throttled'

// Why a periodic release check is allowed or skipped right now. The update
// dialog blocks everything; a busy update flow defers the check to the next
// fire without consuming the throttle window.
export const decideReleaseForegroundCheck = (
  input: ReleaseForegroundCheckDecisionInput,
): ReleaseForegroundCheckOutcome => {
  if (input.dialogVisible) return 'busy'
  if (input.busy) return 'busy'
  if (input.lastCheckAt !== null && input.now - input.lastCheckAt < RELEASE_CHECK_PERIOD_MS)
    return 'throttled'

  return 'run'
}

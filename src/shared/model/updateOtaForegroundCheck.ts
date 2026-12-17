// An OTA check can hit the server for every resume or background transition, so
// allow at most one request per window; skipped (busy) transitions do not
// consume the window.
export const OTA_FOREGROUND_CHECK_THROTTLE_MS = 15 * 60 * 1000

export type OtaCheckTrigger = 'background' | 'foreground'

export interface OtaForegroundCheckDecisionInput {
  isPlayerBusy: boolean
  isReloading: boolean
  isUpdateFlowBusy: boolean
  lastCheckAt: null | number
  now: number
  trigger: OtaCheckTrigger
}

// Whether an OTA check may hit the server right now. A foreground check yields
// to playback (the listener can wait for idle); a background check only
// downloads and must keep working while audio plays, because swiping the app
// away is exactly when the next bundle should be fetched.
export const decideOtaForegroundCheck = (input: OtaForegroundCheckDecisionInput): boolean => {
  if (input.trigger === 'foreground' && input.isPlayerBusy) return false
  if (input.isUpdateFlowBusy) return false
  if (input.isReloading) return false
  if (
    input.lastCheckAt !== null &&
    input.now - input.lastCheckAt < OTA_FOREGROUND_CHECK_THROTTLE_MS
  )
    return false

  return true
}

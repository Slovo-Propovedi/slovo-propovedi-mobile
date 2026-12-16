// A foreground check can hit the OTA server for every resume, so allow at most
// one request per window; skipped (busy) resumes do not consume the window.
export const OTA_FOREGROUND_CHECK_THROTTLE_MS = 15 * 60 * 1000

export interface OtaForegroundCheckDecisionInput {
  isPlayerBusy: boolean
  isReloading: boolean
  isUpdateFlowBusy: boolean
  lastCheckAt: null | number
  now: number
}

// Whether the foreground check may hit the OTA server right now.
export const decideOtaForegroundCheck = (input: OtaForegroundCheckDecisionInput): boolean => {
  if (input.isPlayerBusy) return false
  if (input.isUpdateFlowBusy) return false
  if (input.isReloading) return false
  if (
    input.lastCheckAt !== null &&
    input.now - input.lastCheckAt < OTA_FOREGROUND_CHECK_THROTTLE_MS
  )
    return false

  return true
}

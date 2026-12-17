import { atom } from '@reatom/framework'

// An OTA check can hit the server for every resume or background transition, so
// allow at most one request per window; skipped (busy) transitions do not
// consume the window.
export const OTA_FOREGROUND_CHECK_THROTTLE_MS = 15 * 60 * 1000

export type OtaCheckTrigger = 'background' | 'foreground'

// Session-only signal: a failed background check/download leaves the next warm
// resume to retry even inside the throttle window. It is not persisted on
// purpose — process death is covered by the cold-start ON_LOAD check.
export const otaResumeCheckRequiredAtom = atom(false, 'otaResumeCheckRequiredAtom')

export interface OtaForegroundCheckDecisionInput {
  isForcedResumeCheck: boolean
  isPeriodicCheck: boolean
  isPlayerBusy: boolean
  isReloading: boolean
  isUpdateFlowBusy: boolean
  lastCheckAt: null | number
  now: number
  trigger: OtaCheckTrigger
}

type OtaForegroundCheckOutcome = 'busy' | 'run' | 'throttled'

// Why an OTA check is allowed or skipped right now. A foreground resume yields
// to playback (the listener can wait for idle); a forced resume retry, the
// periodic timer check and a background check only download and must keep
// working while audio plays, because the next bundle is fetched while the
// listener keeps listening.
export const resolveOtaForegroundCheckOutcome = (
  input: OtaForegroundCheckDecisionInput,
): OtaForegroundCheckOutcome => {
  if (input.isUpdateFlowBusy) return 'busy'
  if (input.isReloading) return 'busy'
  if (input.isForcedResumeCheck && input.trigger === 'foreground') return 'run'
  if (input.trigger === 'foreground' && input.isPlayerBusy && !input.isPeriodicCheck) return 'busy'
  if (
    input.lastCheckAt !== null &&
    input.now - input.lastCheckAt < OTA_FOREGROUND_CHECK_THROTTLE_MS
  )
    return 'throttled'

  return 'run'
}

export const decideOtaForegroundCheck = (input: OtaForegroundCheckDecisionInput): boolean =>
  resolveOtaForegroundCheckOutcome(input) === 'run'

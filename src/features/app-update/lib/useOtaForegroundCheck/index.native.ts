import { useAtom, useCtx } from '@reatom/npm-react'
import { useUpdates } from 'expo-updates'
import { useEffect, useRef } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { isPlayingAtom } from 'entities/player'
import {
  checkAndDownloadOtaUpdate,
  isBusyUpdateState,
  type OtaCheckTrigger,
  otaResumeCheckRequiredAtom,
  resolveOtaForegroundCheckOutcome,
  updateDialogVisibleAtom,
  updateStateAtom,
} from 'shared/model'

// TV stays foregrounded for days with no background cycle, so a resume-only check
// would never fire there. One timer covers a long foreground session; it is
// cleared on background and throttled by the same gate as the resume check.
const OTA_FOREGROUND_CHECK_PERIOD_MS = 6 * 60 * 60 * 1000

const RETURNING_APP_STATE_PATTERN = /inactive|background/

const readInitialAppState = (): AppStateStatus => {
  const current = AppState.currentState
  if (current === 'background' || current === 'inactive') return current
  return 'active'
}

// The OTA bundle is downloaded while the app is alive so useOtaAutoApply can
// pick it up once the player is idle or on the next start, instead of waiting
// for a cold start that TV (where the media service keeps the process alive)
// may never perform. Leaving to the background also downloads: Android destroys
// the activity on a swipe-away while the media service may keep JS running long
// enough to fetch the bundle, so the next start applies it without the wait.
export const useOtaForegroundCheck = (): void => {
  const ctx = useCtx()
  const { isRestarting } = useUpdates()
  const [isPlaying] = useAtom(isPlayingAtom)
  const [updateState] = useAtom(updateStateAtom)
  const [updateDialogVisible] = useAtom(updateDialogVisibleAtom)
  const lastCheckAtRef = useRef<null | number>(null)
  const gateRef = useRef({
    isPlayerBusy: false,
    isReloading: false,
    isUpdateFlowBusy: false,
  })

  useEffect(() => {
    gateRef.current = {
      isPlayerBusy: isPlaying,
      isReloading: isRestarting,
      isUpdateFlowBusy: updateDialogVisible || isBusyUpdateState(updateState),
    }
  })

  useEffect(() => {
    const runCheck = (trigger: OtaCheckTrigger, isResumeTransition = false) => {
      const now = Date.now()
      const isForcedResumeCheck =
        isResumeTransition && trigger === 'foreground' && ctx.get(otaResumeCheckRequiredAtom)
      const outcome = resolveOtaForegroundCheckOutcome({
        ...gateRef.current,
        isForcedResumeCheck,
        isPeriodicCheck: trigger === 'foreground' && !isResumeTransition,
        lastCheckAt: lastCheckAtRef.current,
        now,
        trigger,
      })
      const forcedTag = isForcedResumeCheck ? ' forced' : ''
      if (outcome !== 'run') {
        const reason = outcome === 'busy' && isForcedResumeCheck ? 'forced-skipped' : outcome
        console.warn(`[ota] check trigger=${trigger} outcome=${reason}${forcedTag}`)
        return
      }
      console.warn(`[ota] check trigger=${trigger} outcome=run${forcedTag}`)

      if (isForcedResumeCheck) otaResumeCheckRequiredAtom(ctx, false)
      lastCheckAtRef.current = now

      const markFailure = () => {
        if (trigger === 'background' || isForcedResumeCheck) otaResumeCheckRequiredAtom(ctx, true)
      }
      void checkAndDownloadOtaUpdate()
        .then(succeeded => {
          if (succeeded === false) markFailure()
        })
        .catch((error: unknown) => {
          console.warn('[update] foreground OTA check failed:', error)
          markFailure()
        })
    }

    let timer: null | ReturnType<typeof setInterval> = setInterval(
      () => runCheck('foreground'),
      OTA_FOREGROUND_CHECK_PERIOD_MS,
    )
    let appState: AppStateStatus = readInitialAppState()

    const startTimer = () => {
      if (timer) return
      timer = setInterval(() => runCheck('foreground'), OTA_FOREGROUND_CHECK_PERIOD_MS)
    }
    const stopTimer = () => {
      if (!timer) return
      clearInterval(timer)
      timer = null
    }

    const subscription = AppState.addEventListener('change', nextAppState => {
      const previousAppState = appState
      appState = nextAppState
      console.warn(`[ota] appstate ${previousAppState} -> ${nextAppState}`)

      if (nextAppState !== 'active') {
        stopTimer()
        if (previousAppState === 'active' && nextAppState === 'background') runCheck('background')
        return
      }

      startTimer()
      if (previousAppState.match(RETURNING_APP_STATE_PATTERN)) runCheck('foreground', true)
      else console.warn('[ota] check trigger=foreground outcome=cold-ignored')
    })

    return () => {
      subscription.remove()
      stopTimer()
    }
  }, [ctx])
}

import { useAtom } from '@reatom/npm-react'
import { useUpdates } from 'expo-updates'
import { useEffect, useRef } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { isPlayingAtom } from 'entities/player'
import {
  checkAndDownloadOtaUpdate,
  decideOtaForegroundCheck,
  isBusyUpdateState,
  updateDialogVisibleAtom,
  updateStateAtom,
} from 'shared/model'

// TV stays foregrounded for days with no background cycle, so a resume-only check
// would never fire there. One timer covers a long foreground session; it is
// cleared on background and throttled by the same gate as the resume check.
const OTA_FOREGROUND_CHECK_PERIOD_MS = 6 * 60 * 60 * 1000

const RETURNING_APP_STATE_PATTERN = /inactive|background/

// The OTA bundle is downloaded in the foreground so useOtaAutoApply can pick it
// up once the player is idle, instead of waiting for a cold start that TV (where
// the media service keeps the process alive) may never perform.
export const useOtaForegroundCheck = (): void => {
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
    const runCheck = () => {
      const now = Date.now()
      const mayCheck = decideOtaForegroundCheck({
        ...gateRef.current,
        lastCheckAt: lastCheckAtRef.current,
        now,
      })
      if (!mayCheck) return

      lastCheckAtRef.current = now
      void checkAndDownloadOtaUpdate().catch((error: unknown) => {
        console.warn('[update] foreground OTA check failed:', error)
      })
    }

    let timer: null | ReturnType<typeof setInterval> = setInterval(
      runCheck,
      OTA_FOREGROUND_CHECK_PERIOD_MS,
    )
    let appState: AppStateStatus | null = null

    const startTimer = () => {
      if (timer) return
      timer = setInterval(runCheck, OTA_FOREGROUND_CHECK_PERIOD_MS)
    }
    const stopTimer = () => {
      if (!timer) return
      clearInterval(timer)
      timer = null
    }

    const subscription = AppState.addEventListener('change', nextAppState => {
      const isResuming = !!appState?.match(RETURNING_APP_STATE_PATTERN) && nextAppState === 'active'
      appState = nextAppState

      if (nextAppState !== 'active') {
        stopTimer()
        return
      }

      startTimer()
      if (isResuming) runCheck()
    })

    return () => {
      subscription.remove()
      stopTimer()
    }
  }, [])
}

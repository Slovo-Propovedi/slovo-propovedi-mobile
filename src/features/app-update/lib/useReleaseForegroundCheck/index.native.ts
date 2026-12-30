import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import {
  checkForUpdateAction,
  decideReleaseForegroundCheck,
  isBusyUpdateState,
  RELEASE_CHECK_PERIOD_MS,
  updateDialogVisibleAtom,
  updateStateAtom,
} from 'shared/model'

// TV/projector devices keep the app process alive in the foreground for days,
// so the cold-start release check may never run again. One foreground timer
// covers that; skipped (busy) fires do not consume the throttle window.
export const useReleaseForegroundCheck = (): void => {
  const checkForUpdate = useAction(checkForUpdateAction)
  const [updateState] = useAtom(updateStateAtom)
  const [updateDialogVisible] = useAtom(updateDialogVisibleAtom)
  const lastCheckAtRef = useRef<null | number>(null)
  const gateRef = useRef({ busy: false, dialogVisible: false })

  useEffect(() => {
    gateRef.current = {
      busy: isBusyUpdateState(updateState),
      dialogVisible: updateDialogVisible,
    }
  })

  useEffect(() => {
    const runCheck = () => {
      const now = Date.now()
      const outcome = decideReleaseForegroundCheck({
        ...gateRef.current,
        lastCheckAt: lastCheckAtRef.current,
        now,
      })
      if (outcome !== 'run') return
      lastCheckAtRef.current = now
      void checkForUpdate()
    }

    const startTimer = () => setInterval(runCheck, RELEASE_CHECK_PERIOD_MS)
    let timer: null | ReturnType<typeof setInterval> =
      AppState.currentState === 'active' ? startTimer() : null

    const stopTimer = () => {
      if (!timer) return
      clearInterval(timer)
      timer = null
    }

    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState !== 'active') {
        stopTimer()
        return
      }
      if (timer) return
      timer = startTimer()
    })

    return () => {
      subscription.remove()
      stopTimer()
    }
  }, [checkForUpdate])
}

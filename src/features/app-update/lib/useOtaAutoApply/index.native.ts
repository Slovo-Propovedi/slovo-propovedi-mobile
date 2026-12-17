import { useAtom } from '@reatom/npm-react'
import { UpdateInfoType, useUpdates } from 'expo-updates'
import { useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { isPlayingAtom } from 'entities/player'
import {
  decideOtaAutoApply,
  isBusyUpdateState,
  updateDialogVisibleAtom,
  updateStateAtom,
} from 'shared/model'
import { DarkTheme, LightTheme, useTheme } from 'shared/ui/theme'
import { applyReload } from './applyReload'

// Grace period so a brief pause (a track change, a phone call) does not reload the app.
const OTA_AUTO_APPLY_DELAY_MS = 5000

// The Android media service keeps the process alive after the app is swiped away,
// so a downloaded bundle would otherwise wait for a cold start that never comes.
export const useOtaAutoApply = (): void => {
  const { downloadedUpdate, isDownloading, isRestarting, isUpdatePending } = useUpdates()
  const [isPlaying] = useAtom(isPlayingAtom)
  // A bundle downloaded while backgrounded must wait for the user to return:
  // reloading a backgrounded app would restart it unseen (and could interrupt
  // background audio). An unset state is the pre-bridge launch, i.e. foreground.
  const [isAppActive, setIsAppActive] = useState(
    () => (AppState.currentState ?? 'active') === 'active',
  )
  const [updateState] = useAtom(updateStateAtom)
  const [updateDialogVisible] = useAtom(updateDialogVisibleAtom)
  const { isLight } = useTheme()
  const appliedUpdateIdRef = useRef<null | string>(null)
  const lastApplyLogRef = useRef<null | string>(null)
  // Native cold-start parity: the canvas is the fixed brand color (orange in light,
  // black in dark), not a Material You dynamic color. The scheme's contour mark sits on it.
  const reloadBackgroundColor = isLight ? LightTheme.primary : DarkTheme.background

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      setIsAppActive(nextState === 'active')
    })

    return () => subscription.remove()
  }, [])

  useEffect(() => {
    const pendingUpdateId =
      downloadedUpdate?.type === UpdateInfoType.NEW ? downloadedUpdate.updateId : null

    const shouldApply = decideOtaAutoApply({
      appliedUpdateId: appliedUpdateIdRef.current,
      isAppActive,
      isPendingUpdate: isUpdatePending && !isDownloading,
      isPlayerBusy: isPlaying,
      isReloading: isRestarting,
      isUpdateFlowBusy: updateDialogVisible || isBusyUpdateState(updateState),
      pendingUpdateId,
    })
    const logApplyDecision = (decision: string, key: string) => {
      if (lastApplyLogRef.current === key) return
      lastApplyLogRef.current = key
      console.warn(`[ota] apply ${decision} id=${pendingUpdateId}`)
    }
    if (pendingUpdateId && shouldApply)
      logApplyDecision('waiting-idle', `waiting-idle:${pendingUpdateId}`)
    else if (pendingUpdateId && isPlaying)
      logApplyDecision('deferred-player-busy', `deferred-player-busy:${pendingUpdateId}`)
    else if (pendingUpdateId && !isAppActive)
      logApplyDecision('waiting-idle (background)', `waiting-idle:${pendingUpdateId}`)
    if (!shouldApply) return

    const timer = setTimeout(() => {
      // Mark at fire time: a cancelled timer may still be re-armed later.
      appliedUpdateIdRef.current = pendingUpdateId
      console.warn(`[ota] apply applied id=${pendingUpdateId}`)
      void applyReload(reloadBackgroundColor, isLight)
    }, OTA_AUTO_APPLY_DELAY_MS)

    return () => clearTimeout(timer)
  }, [
    downloadedUpdate,
    isAppActive,
    isDownloading,
    isLight,
    isPlaying,
    isRestarting,
    isUpdatePending,
    reloadBackgroundColor,
    updateDialogVisible,
    updateState,
  ])
}

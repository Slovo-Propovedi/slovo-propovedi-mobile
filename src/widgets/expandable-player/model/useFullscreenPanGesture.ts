import { useAtom } from '@reatom/npm-react'
import { Gesture } from 'react-native-gesture-handler'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { showDetailsAtom } from '../model/showDetailsAtom'
import { showPlaylistAtom } from '../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../model/showSoundSettingsAtom'
import { getClosePanDecision } from './closePanDecision'
import { playlistScrollYSv } from './playlistScrollY'
import { settleProgress } from './settleProgress'

interface UseFullscreenPanGestureParams {
  close: () => void
  disabled?: boolean
  expanded: boolean
  progress: SharedValue<number>
  screenHeight: number
}

export const useFullscreenPanGesture = ({
  close,
  disabled = false,
  expanded,
  progress,
  screenHeight,
}: UseFullscreenPanGestureParams) => {
  const [showPlaylist, setShowPlaylist] = useAtom(showPlaylistAtom)
  const [showDetails] = useAtom(showDetailsAtom)
  const [showSoundSettings] = useAtom(showSoundSettingsAtom)
  const startY = useSharedValue(0)
  const startTouchY = useSharedValue(0)
  const hasStarted = useSharedValue(false)

  return expanded && !disabled
    ? Gesture.Pan()
        // The list stays interactive: manual activation lets the queue's native
        // scroll own a downward drag whenever the list is scrolled.
        .enabled(!showDetails && !showSoundSettings)
        .manualActivation(true)
        .onBegin(event => {
          'worklet'
          startTouchY.value = event.y
          hasStarted.value = false
        })
        .onTouchesMove((event, stateManager) => {
          'worklet'
          const touch = event.allTouches[0]
          if (!touch) return
          const decision = getClosePanDecision({
            isPlaylistOpen: showPlaylist,
            scrollY: playlistScrollYSv.value,
            translationY: touch.y - startTouchY.value,
          })
          if (decision === 'activate') stateManager.activate()
          else if (decision === 'fail') stateManager.fail()
        })
        .onStart(() => {
          'worklet'
          if (showDetails || showSoundSettings) return
          hasStarted.value = true
          // A drag on the surface outside the list closes the queue and then
          // keeps driving the collapse; the atom flip is async, so the drag
          // must not re-check it on the following frames.
          if (showPlaylist) scheduleOnRN(setShowPlaylist, false)
          startY.value = progress.value
        })
        .onUpdate(e => {
          'worklet'
          if (showDetails || showSoundSettings) return
          const dragProgress = e.translationY / (screenHeight - 100)
          // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional .value mutation in gesture worklet
          progress.value = Math.max(0, 1 - dragProgress)
        })
        .onEnd(e => {
          'worklet'
          if (showDetails || showSoundSettings) return
          if (e.velocityY > 500 || progress.value < 0.5) {
            settleProgress(progress, 0)
            scheduleOnRN(close)
          } else settleProgress(progress, 1)
        })
        .onFinalize((_e, success) => {
          'worklet'
          // A cancelled gesture never runs onEnd: settle to the nearest rest so
          // the binary sheet cannot freeze mid-flight. The atom flip stays on
          // the success path only. A pan that never activated (it failed to the
          // list) has no mid-flight pose to settle.
          if (success || showDetails || showSoundSettings || !hasStarted.value) return
          hasStarted.value = false

          settleProgress(progress, progress.value < 0.5 ? 0 : 1)
        })
    : Gesture.Pan().enabled(false)
}

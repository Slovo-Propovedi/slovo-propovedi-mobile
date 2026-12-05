import { useAtom } from '@reatom/npm-react'
import { Gesture } from 'react-native-gesture-handler'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { showDetailsAtom } from '../model/showDetailsAtom'
import { showPlaylistAtom } from '../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../model/showSoundSettingsAtom'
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
  const [showSoundSettings, setShowSoundSettings] = useAtom(showSoundSettingsAtom)
  const startY = useSharedValue(0)

  return expanded && !disabled
    ? Gesture.Pan()
        .enabled(!showPlaylist && !showDetails && !showSoundSettings)
        .activeOffsetY(15)
        .onStart(() => {
          'worklet'
          if (showPlaylist) {
            scheduleOnRN(setShowPlaylist, false)
            return
          }
          if (showSoundSettings) {
            scheduleOnRN(setShowSoundSettings, false)
            return
          }
          if (showDetails) return
          startY.value = progress.value
        })
        .onUpdate(e => {
          'worklet'
          if (showPlaylist || showDetails || showSoundSettings) return
          const dragProgress = e.translationY / (screenHeight - 100)
          // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional .value mutation in gesture worklet
          progress.value = Math.max(0, 1 - dragProgress)
        })
        .onEnd(e => {
          'worklet'
          if (showPlaylist || showDetails || showSoundSettings) return
          if (e.velocityY > 500 || progress.value < 0.5) {
            settleProgress(progress, 0)
            scheduleOnRN(close)
          } else settleProgress(progress, 1)
        })
        .onFinalize((_e, success) => {
          'worklet'
          // A cancelled gesture never runs onEnd: settle to the nearest rest so
          // the binary sheet cannot freeze mid-flight. The atom flip stays on
          // the success path only.
          if (success || showPlaylist || showDetails || showSoundSettings) return

          settleProgress(progress, progress.value < 0.5 ? 0 : 1)
        })
    : Gesture.Pan().enabled(false)
}

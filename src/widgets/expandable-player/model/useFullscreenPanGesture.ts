import { useAtom } from '@reatom/npm-react'
import { Gesture } from 'react-native-gesture-handler'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import {
  type ContainerTransformChannels,
  getContainerCollapseTravel,
} from '../lib/getContainerTransformStyle'
import { showDetailsAtom } from '../model/showDetailsAtom'
import { showPlaylistAtom } from '../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../model/showSoundSettingsAtom'
import { setExpandGestureActive } from './expandGestureActivity'
import { settleProgress } from './settleProgress'

interface UseFullscreenPanGestureParams {
  /** Shared pre-paint geometry channels: the collapse travel derives from them. */
  channels: ContainerTransformChannels
  close: () => void
  disabled?: boolean
  expanded: boolean
  progress: SharedValue<number>
}

/**
 * Fullscreen collapse pan of the cover view. While the queue is open the pan
 * is disabled: swipe-down no longer closes the queue (the queue closes through
 * the transport playlist toggle and the Back/Escape cascade only), and the
 * pager pull gesture owns downward drags on the queue surface.
 * @param root0 - Fullscreen collapse gesture params.
 * @param root0.channels - Shared pre-paint geometry channels (collapse travel source).
 * @param root0.close - Collapses the sheet to the mini pill.
 * @param root0.disabled - External disable flag (e.g. Open menu).
 * @param root0.expanded - Whether the fullscreen sheet is expanded.
 * @param root0.progress - Expand/collapse progress shared value.
 */
export const useFullscreenPanGesture = ({
  channels,
  close,
  disabled = false,
  expanded,
  progress,
}: UseFullscreenPanGestureParams) => {
  const [showPlaylist] = useAtom(showPlaylistAtom)
  const [showDetails] = useAtom(showDetailsAtom)
  const [showSoundSettings] = useAtom(showSoundSettingsAtom)
  const startY = useSharedValue(0)
  const hasStarted = useSharedValue(false)

  return expanded && !disabled && !showPlaylist
    ? Gesture.Pan()
        .enabled(!showDetails && !showSoundSettings)
        .onStart(() => {
          'worklet'
          if (showDetails || showSoundSettings) return
          hasStarted.value = true
          startY.value = progress.value
          setExpandGestureActive(true)
        })
        .onUpdate(e => {
          'worklet'
          if (showDetails || showSoundSettings) return
          const collapseTravel = getContainerCollapseTravel(channels)
          if (collapseTravel <= 0) return
          const dragProgress = e.translationY / collapseTravel
          // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional .value mutation in gesture worklet
          progress.value = Math.min(1, Math.max(0, startY.value - dragProgress))
        })
        .onEnd(e => {
          'worklet'
          if (showDetails || showSoundSettings) return
          hasStarted.value = false
          if (e.velocityY > 500 || progress.value < 0.5) {
            settleProgress(progress, 0)
            scheduleOnRN(close)
          } else settleProgress(progress, 1)
        })
        .onFinalize((_e, success) => {
          'worklet'
          setExpandGestureActive(false)
          // A cancelled gesture never runs onEnd: settle to the nearest rest so
          // the binary sheet cannot freeze mid-flight. A pan that never
          // activated has no mid-flight pose to settle.
          if (success || showDetails || showSoundSettings || !hasStarted.value) return
          hasStarted.value = false
          const target = progress.value < 0.5 ? 0 : 1

          settleProgress(progress, target)
          // A cancel that lands collapsed must close the fullscreen atom too,
          // otherwise the player stays logically expanded over the list (light
          // status bar, fullscreen pan still owning the next swipe).
          if (target === 0) scheduleOnRN(close)
        })
    : Gesture.Pan().enabled(false)
}

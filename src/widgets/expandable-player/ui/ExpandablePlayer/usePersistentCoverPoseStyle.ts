import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { getPillTuckScreenY } from '../../lib/pillGroupPose'
import { getQueueClipWindow } from '../../lib/queueClipWindow'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { miniPillOpacitySv } from '../../model/miniPillFade'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { getExpandArtworkFlightFromChannels } from './getExpandArtworkFlightFromChannels'
import { getQueueCoverLocalPose } from './queueCoverPose'

/**
 * Animated pose style of the persistent cover: the expand flight, the queue
 * morph (skipped on wide in favour of the panel shift) and the pill tuck, all
 * read from the shared worklet channels so the cover stays pixel-locked with
 * the other persistent layers. Worklet-safe animated style.
 * @param input - Cover pose inputs.
 * @param input.channels - Shared pre-paint window geometry channels.
 * @param input.clipTop - Panel clip edge in container-local dp.
 * @param input.isQueueSurface - Whether the queue surface owns the clip window.
 * @param input.isWide - Whether the wide fullscreen layout applies.
 * @param input.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param input.panelWidth - Width of the wide queue panel, in dp.
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param input.reducedMotion - Whether the system asks for reduced motion.
 * @param input.showDetails - Whether the details overlay hides the cover.
 * @param input.tuckFocusProgress - Search-focus tuck progress driver.
 * @param input.tuckPillShift - Compact ↔ wide layout slide driver.
 */
export const usePersistentCoverPoseStyle = ({
  channels,
  clipTop,
  isQueueSurface,
  isWide,
  morphProgress,
  panelWidth,
  progress,
  reducedMotion,
  showDetails,
  tuckFocusProgress,
  tuckPillShift,
}: {
  channels: ExpandFlightGeometry
  clipTop: number
  isQueueSurface: boolean
  isWide: boolean
  morphProgress: SharedValue<number>
  panelWidth: number
  progress: SharedValue<number>
  reducedMotion: boolean
  showDetails: boolean
  tuckFocusProgress: SharedValue<number>
  tuckPillShift: SharedValue<number>
}) =>
  useAnimatedStyle(() => {
    const flight = getExpandArtworkFlightFromChannels(channels)
    const p = progress.value
    const tuckY = getPillTuckScreenY(tuckFocusProgress.value, tuckPillShift.value, p)
    const clip = getQueueClipWindow({
      clipTop,
      expandProgress: p,
      fullScreenHeight: channels.fullScreenHeightShared.value,
      isQueueSurface,
      morphProgress: morphProgress.value,
      pageHeight: queuePagerPageHeightSv.value,
      wide: isWide,
    })
    const pose = getQueueCoverLocalPose(
      p,
      flight,
      channels,
      reducedMotion,
      tuckY,
      getQueueFlightOffset({
        expandP: p,
        morphQ: morphProgress.value,
        pageHeight: queuePagerPageHeightSv.value,
        pagerProgress: queuePagerProgressSv.value,
        panelWidth,
        reducedMotion,
        scrollY: playlistScrollYSv.value,
        wide: isWide,
      }),
    )

    return {
      borderRadius: pose.borderRadius,
      opacity: showDetails ? 0 : p > 0 ? 1 : miniPillOpacitySv.value,
      transform: [
        { translateX: pose.translateX },
        { translateY: pose.translateY + clip.layerOffsetY },
        { scaleX: pose.scaleX },
        { scaleY: pose.scaleY },
      ],
    }
  })

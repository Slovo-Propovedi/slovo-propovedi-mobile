import { type SharedValue, useDerivedValue } from 'react-native-reanimated'
import { getPillTuckScreenY } from '../../lib/pillGroupPose'
import { getQueueClipWindow } from '../../lib/queueClipWindow'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { getLocalQueueTitlePose } from './expandQueueTitleLocalPose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'

/**
 * Container-local title pose across the expand and queue flights, including
 * the sum of the shared queue flight offset and the clip-window layer offset.
 * Both offsets come from the shared worklet sources, so the title stays
 * pixel-locked with the clip wrapper and the other queue layers. On the wide
 * layout the queue offset carries the panel shift instead of the compact slot
 * morph and the clip stays inactive.
 * @param input - Shared channels, cached flights and progress/geometry inputs.
 * @param input.channels - Shared pre-paint window geometry channels.
 * @param input.clipTop - Panel clip edge in container-local dp.
 * @param input.isQueueSurface - Whether the queue surface is mounted in list mode.
 * @param input.isWide - Whether the wide fullscreen layout applies.
 * @param input.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param input.panelWidth - Width of the wide queue panel, in dp.
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param input.reducedMotion - Whether the system asks for reduced motion.
 * @param input.tuckFocusProgress - Search-focus tuck progress driver.
 * @param input.tuckPillShift - Compact ↔ wide layout slide driver.
 */
export const useTitleQueuePose = ({
  channels,
  clipTop,
  isQueueSurface,
  isWide,
  morphProgress,
  panelWidth,
  progress,
  reducedMotion,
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
  tuckFocusProgress: SharedValue<number>
  tuckPillShift: SharedValue<number>
}) =>
  useDerivedValue(() => {
    const flight = getExpandTitleFlightFromChannels(channels)
    const p = progress.value
    const q = morphProgress.value
    const clip = getQueueClipWindow({
      clipTop,
      expandProgress: p,
      fullScreenHeight: channels.fullScreenHeightShared.value,
      isQueueSurface,
      morphProgress: q,
      pageHeight: queuePagerPageHeightSv.value,
      wide: isWide,
    })
    const titlePose = getLocalQueueTitlePose(
      p,
      flight,
      channels,
      reducedMotion,
      getQueueFlightOffset({
        expandP: p,
        morphQ: q,
        pageHeight: queuePagerPageHeightSv.value,
        pagerProgress: queuePagerProgressSv.value,
        panelWidth,
        reducedMotion,
        scrollY: playlistScrollYSv.value,
        wide: isWide,
      }),
      getPillTuckScreenY(tuckFocusProgress.value, tuckPillShift.value, p),
    )

    return { ...titlePose, translateY: titlePose.translateY + clip.layerOffsetY }
  })

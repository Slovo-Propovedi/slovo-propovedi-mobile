import { type SharedValue, useDerivedValue } from 'react-native-reanimated'
import { getPillTuckScreenY } from '../../lib/pillGroupPose'
import { getQueueClipWindow } from '../../lib/queueClipWindow'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { type ExpandFlightGeometries } from './expandFlightDerivedContext'
import { getLocalQueueTitlePose } from './expandQueueTitleLocalPose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'

/**
 * Container-local title pose across the expand and queue flights, including
 * the sum of the shared queue flight offset and the clip-window layer offset.
 * Both offsets come from the shared worklet sources, so the title stays
 * pixel-locked with the clip wrapper and the other queue layers.
 * @param input - Shared channels, cached flights and progress/geometry inputs.
 * @param input.channels - Shared pre-paint window geometry channels.
 * @param input.clipTop - Panel clip edge in container-local dp.
 * @param input.derivedFlight - Cached channel-derived flights, when provided.
 * @param input.isQueueSurface - Whether the queue surface is mounted in list mode.
 * @param input.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param input.reducedMotion - Whether the system asks for reduced motion.
 * @param input.tuckFocusProgress - Search-focus tuck progress driver.
 * @param input.tuckPillShift - Compact ↔ wide layout slide driver.
 */
export const useTitleQueuePose = ({
  channels,
  clipTop,
  derivedFlight,
  isQueueSurface,
  morphProgress,
  progress,
  reducedMotion,
  tuckFocusProgress,
  tuckPillShift,
}: {
  channels: ExpandFlightGeometry
  clipTop: number
  derivedFlight: { value: ExpandFlightGeometries } | null
  isQueueSurface: boolean
  morphProgress: SharedValue<number>
  progress: SharedValue<number>
  reducedMotion: boolean
  tuckFocusProgress: SharedValue<number>
  tuckPillShift: SharedValue<number>
}) =>
  useDerivedValue(() => {
    const flight = derivedFlight?.value.title ?? getExpandTitleFlightFromChannels(channels)
    const p = progress.value
    const q = morphProgress.value
    const clip = getQueueClipWindow({
      clipTop,
      expandProgress: p,
      fullScreenHeight: channels.fullScreenHeightShared.value,
      isQueueSurface,
      morphProgress: q,
      pageHeight: queuePagerPageHeightSv.value,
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
        reducedMotion,
        scrollY: playlistScrollYSv.value,
      }),
      getPillTuckScreenY(tuckFocusProgress.value, tuckPillShift.value, p),
    )

    return { ...titlePose, translateY: titlePose.translateY + clip.layerOffsetY }
  })

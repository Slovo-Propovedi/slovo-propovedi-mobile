import { type SharedValue, useDerivedValue } from 'react-native-reanimated'
import { FONT_SIZES } from 'shared/ui/theme'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { FULLSCREEN_TRACK_FONT_SIZE } from '../../lib/trackTextMetrics'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getTitleQueueViewportWidth } from './getTitleQueueViewportWidth'

/**
 * Marquee viewport of the persistent title across the queue morph: the mini
 * threshold in flight, the fullscreen TrackInfoRow width at rest, narrowing to
 * the compact queue title slot at the list end (wide keeps the fullscreen
 * width, since the title never morphs into the compact row there). Worklet-safe
 * derived value.
 * @param input - Shared channels, cached flights and progress channels.
 * @param input.channels - Shared pre-paint window geometry channels.
 * @param input.isWide - Whether the wide fullscreen layout applies.
 * @param input.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const useTitleQueueViewportWidth = ({
  channels,
  isWide,
  morphProgress,
  progress,
}: {
  channels: ExpandFlightGeometry
  isWide: boolean
  morphProgress: SharedValue<number>
  progress: SharedValue<number>
}) =>
  useDerivedValue(() => {
    const flight = getExpandTitleFlightFromChannels(channels)
    const compact = getQueueCompactSlots(channels).title
    const compactViewport = compact.width / (FONT_SIZES.lg / FULLSCREEN_TRACK_FONT_SIZE)

    return getTitleQueueViewportWidth(
      progress.value,
      flight,
      morphProgress.value,
      compactViewport,
      isWide,
    )
  })

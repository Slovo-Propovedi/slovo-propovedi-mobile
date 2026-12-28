import { type SharedValue, useDerivedValue } from 'react-native-reanimated'
import { FONT_SIZES } from 'shared/ui/theme'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { getQueueMorphWindowProgress } from '../../lib/queueMorphPose'
import { FULLSCREEN_TRACK_FONT_SIZE } from '../../lib/trackTextMetrics'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { type ExpandFlightGeometries } from './expandFlightDerivedContext'
import { getTitleMarqueeViewportWidth } from './expandTitlePose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'

/**
 * Marquee viewport of the persistent title across the queue morph: the mini
 * threshold in flight, the fullscreen TrackInfoRow width at rest, narrowing to
 * the compact queue title slot at the list end. Worklet-safe derived value.
 * @param input - Shared channels, cached flights and progress channels.
 * @param input.channels - Shared pre-paint window geometry channels.
 * @param input.derivedFlight - Cached channel-derived flights, when provided.
 * @param input.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const useTitleQueueViewportWidth = ({
  channels,
  derivedFlight,
  morphProgress,
  progress,
}: {
  channels: ExpandFlightGeometry
  derivedFlight: { value: ExpandFlightGeometries } | null
  morphProgress: SharedValue<number>
  progress: SharedValue<number>
}) =>
  useDerivedValue(() => {
    const flight = derivedFlight?.value.title ?? getExpandTitleFlightFromChannels(channels)
    const baseWidth = getTitleMarqueeViewportWidth(progress.value, flight)
    const queueProgress = morphProgress.value
    if (queueProgress <= 0) return baseWidth

    const compact = getQueueCompactSlots(channels).title
    const t = getQueueMorphWindowProgress(queueProgress)
    const compactViewport = compact.width / (FONT_SIZES.lg / FULLSCREEN_TRACK_FONT_SIZE)

    return baseWidth + (compactViewport - baseWidth) * t
  })

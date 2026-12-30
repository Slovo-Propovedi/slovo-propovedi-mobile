import { makeMutable } from 'react-native-reanimated'
import { FONT_SIZES } from 'shared/ui/theme'
import { MORPH_ARTWORK_END } from '../../lib/getMorphPoses'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { FULLSCREEN_TRACK_FONT_SIZE } from '../../lib/trackTextMetrics'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getTitleMarqueeViewportWidth } from './expandTitlePose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getTitleQueueViewportWidth } from './getTitleQueueViewportWidth'

const makeGeometry = (): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(400),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(800),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(400),
  tabBarHeightShared: makeMutable(98),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(20),
})

const compactViewportWidth = (geometry: ExpandFlightGeometry) => {
  const compact = getQueueCompactSlots(geometry).title

  return compact.width / (FONT_SIZES.lg / FULLSCREEN_TRACK_FONT_SIZE)
}

describe('getTitleQueueViewportWidth', () => {
  test('narrows the narrow marquee viewport toward the compact queue title slot', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const base = getTitleMarqueeViewportWidth(1, flight)
    const compact = compactViewportWidth(geometry)
    const mid = getTitleQueueViewportWidth(1, flight, MORPH_ARTWORK_END / 2, compact, false)

    expect(mid).toBeCloseTo((base + compact) / 2, 10)
    expect(getTitleQueueViewportWidth(1, flight, MORPH_ARTWORK_END, compact, false)).toBeCloseTo(
      compact,
      10,
    )
  })

  test('keeps the fullscreen marquee viewport on the wide layout at any morph progress', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const base = getTitleMarqueeViewportWidth(1, flight)
    const compact = compactViewportWidth(geometry)

    for (const morphQ of [0, 0.35, 0.7, 1])
      expect(getTitleQueueViewportWidth(1, flight, morphQ, compact, true)).toBe(base)
  })

  test('keeps the rest viewport before the queue starts', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const base = getTitleMarqueeViewportWidth(0, flight)

    expect(getTitleQueueViewportWidth(0, flight, 0, compactViewportWidth(geometry), false)).toBe(
      base,
    )
  })
})

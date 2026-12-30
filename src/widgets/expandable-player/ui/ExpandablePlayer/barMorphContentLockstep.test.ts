import { makeMutable } from 'react-native-reanimated'
import { BAR_BOTTOM_INSET_MIN, BAR_ROW_MIN_HEIGHT } from 'shared/ui/layout'
import { getFlightSheetRect } from '../../lib/getFlightSheetRect'
import { getMiniPlayerGeometry } from '../../lib/getMiniPlayerGeometry'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getExpandArtworkFlightFromChannels } from './getExpandArtworkFlightFromChannels'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getExpandTransportFlightFromChannels } from './getExpandTransportFlightFromChannels'

const SCREEN_WIDTH = 400
const SCREEN_HEIGHT = 800
const TAB_BAR_HEIGHT = BAR_ROW_MIN_HEIGHT + BAR_BOTTOM_INSET_MIN
const SAMPLES = [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1]

const channelsAt = (barProgress: number): ExpandFlightGeometry => ({
  barProgress: makeMutable(barProgress),
  contentWidthShared: makeMutable(SCREEN_WIDTH),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(SCREEN_HEIGHT),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(SCREEN_WIDTH),
  tabBarHeightShared: makeMutable(TAB_BAR_HEIGHT),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable<number>(BAR_BOTTOM_INSET_MIN),
})

const sampleAt = (barProgress: number) => {
  const channels = channelsAt(barProgress)
  const pill = getMiniPlayerGeometry({
    barProgress,
    contentWidth: SCREEN_WIDTH,
    fullScreenHeight: SCREEN_HEIGHT,
    screenWidth: SCREEN_WIDTH,
    tabBarHeight: TAB_BAR_HEIGHT,
    wideBottomInset: BAR_BOTTOM_INSET_MIN,
  })
  const title = getExpandTitleFlightFromChannels(channels)
  const transport = getExpandTransportFlightFromChannels(channels)
  const cover = getExpandArtworkFlightFromChannels(channels)

  return {
    coverCenterX: cover.miniCenterX,
    glass: getFlightSheetRect(0, channels),
    pill,
    titleRect: title.miniRect,
    transportCenterX: transport.mini.play.centerX,
  }
}

describe('bar-morph content lockstep with the glass substrate', () => {
  test('glass rect and pill geometry agree at every sample', () => {
    for (const bar of SAMPLES) {
      const { glass, pill } = sampleAt(bar)

      expect(glass.left).toBeCloseTo(pill.left, 6)
      expect(glass.top).toBeCloseTo(pill.top, 6)
      expect(glass.width).toBeCloseTo(pill.width, 6)
      expect(glass.height).toBeCloseTo(pill.height, 6)
    }
  })

  test('cover and title left track the glass left edge with a constant offset', () => {
    const base = sampleAt(0)
    const coverOffset = base.coverCenterX - base.glass.left
    const titleOffset = base.titleRect.left - base.glass.left

    for (const bar of SAMPLES) {
      const sample = sampleAt(bar)

      expect(sample.coverCenterX - sample.glass.left).toBeCloseTo(coverOffset, 6)
      expect(sample.titleRect.left - sample.glass.left).toBeCloseTo(titleOffset, 6)
    }
  })

  test('title width follows the pill width on one constant curve (no mid-morph step)', () => {
    const start = sampleAt(SAMPLES[0])
    const end = sampleAt(SAMPLES[SAMPLES.length - 1])
    const slope =
      (end.titleRect.width - start.titleRect.width) / (end.pill.width - start.pill.width)

    for (let index = 1; index < SAMPLES.length; index++) {
      const previous = sampleAt(SAMPLES[index - 1])
      const current = sampleAt(SAMPLES[index])
      const outputDelta = current.titleRect.width - previous.titleRect.width
      const inputDelta = current.pill.width - previous.pill.width

      expect(outputDelta).toBeCloseTo(slope * inputDelta, 6)
    }
  })

  test('transport centre follows the pill right edge on one constant curve (no mid-morph step)', () => {
    const pillRight = (sample: ReturnType<typeof sampleAt>) => sample.pill.left + sample.pill.width
    const start = sampleAt(SAMPLES[0])
    const end = sampleAt(SAMPLES[SAMPLES.length - 1])
    const slope =
      (end.transportCenterX - start.transportCenterX) / (pillRight(end) - pillRight(start))

    for (let index = 1; index < SAMPLES.length; index++) {
      const previous = sampleAt(SAMPLES[index - 1])
      const current = sampleAt(SAMPLES[index])
      const outputDelta = current.transportCenterX - previous.transportCenterX
      const inputDelta = pillRight(current) - pillRight(previous)

      expect(outputDelta).toBeCloseTo(slope * inputDelta, 6)
    }
  })
})

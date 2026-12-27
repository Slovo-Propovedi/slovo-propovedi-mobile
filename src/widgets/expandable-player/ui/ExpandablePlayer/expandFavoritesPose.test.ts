import { makeMutable } from 'react-native-reanimated'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { FAVORITE_CLUSTER_WIDTH } from '../FullscreenContent/favoriteButtonStyles'
import { getExpandFavoritesPose } from './expandFavoritesPose'
import { getExpandTitlePose } from './expandTitlePose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'

const makeGeometry = (overrides: Partial<ExpandFlightGeometry> = {}): ExpandFlightGeometry => ({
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
  ...overrides,
})

const PROGRESS_START = 0.9
const PROGRESS_END = 1
const SAMPLES = 80

const compactGeometry = makeGeometry()
const wideGeometry = makeGeometry({
  contentWidthShared: makeMutable(1024),
  fullScreenHeightShared: makeMutable(768),
  screenWidthShared: makeMutable(1024),
})

const restLeftOf = (flight: ReturnType<typeof getExpandTitleFlightFromChannels>) =>
  flight.fullRect.left + flight.fullRect.width

const titleRectAt = (p: number, flight: ReturnType<typeof getExpandTitleFlightFromChannels>) => {
  const pose = getExpandTitlePose(p, flight)
  const left = flight.containerLeft * (1 - p) + flight.fullRect.left + pose.translateX
  const top = flight.containerTop * (1 - p) + flight.fullRect.top + pose.translateY

  return {
    bottom: top + flight.fullRect.height * pose.clipScaleY,
    left,
    right: left + flight.fullRect.width * pose.clipScaleX,
    top,
  }
}

const clusterCenterAt = (
  p: number,
  flight: ReturnType<typeof getExpandTitleFlightFromChannels>,
  channels: ExpandFlightGeometry,
) => {
  const pose = getExpandFavoritesPose(p, flight, channels)
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
    p,
    channels,
  )
  const restLeft = restLeftOf(flight)
  const localLeft = restLeft + pose.translateX
  const centerX = translateX + scaleX * localLeft + (FAVORITE_CLUSTER_WIDTH * scaleX) / 2
  const rowCenterY = flight.fullRect.top + flight.fullRect.height / 2
  const centerY =
    translateY +
    scaleY * channels.fullScreenHeightShared.value +
    rowCenterY -
    channels.fullScreenHeightShared.value

  return { centerX, centerY, opacity: pose.opacity, pose }
}

const sampleWindow = (
  flight: ReturnType<typeof getExpandTitleFlightFromChannels>,
  channels: ExpandFlightGeometry,
) => {
  const samples = []
  for (let step = 0; step <= SAMPLES; step += 1) {
    const p = PROGRESS_START + ((PROGRESS_END - PROGRESS_START) * step) / SAMPLES
    samples.push({ p, ...clusterCenterAt(p, flight, channels), rect: titleRectAt(p, flight) })
  }

  return samples
}

const insideRect = (sample: ReturnType<typeof sampleWindow>[number]) =>
  sample.centerX >= sample.rect.left &&
  sample.centerX <= sample.rect.right &&
  sample.centerY >= sample.rect.top &&
  sample.centerY <= sample.rect.bottom

describe('getExpandFavoritesPose', () => {
  const flight = getExpandTitleFlightFromChannels(compactGeometry)
  const restLeft = restLeftOf(flight)
  const restCenter = restLeft + FAVORITE_CLUSTER_WIDTH / 2

  test('stays hidden before the growth window and starts a cluster width behind its slot', () => {
    for (const p of [0, 0.5, 0.85, PROGRESS_START])
      expect(getExpandFavoritesPose(p, flight, compactGeometry).opacity).toBe(0)

    const start = clusterCenterAt(PROGRESS_START, flight, compactGeometry)
    expect(start.centerX).toBeCloseTo(restCenter - FAVORITE_CLUSTER_WIDTH, 6)
  })

  test('lands on the exact rest slot with full opacity at p = 1', () => {
    expect(getExpandFavoritesPose(1, flight, compactGeometry)).toEqual({
      opacity: 1,
      translateX: 0,
    })
  })

  test('never shows the cluster while its centre is inside the title block rect', () => {
    const samples = sampleWindow(flight, compactGeometry)
    let previousOpacity = 0
    let sawRamp = false

    for (const sample of samples) {
      if (insideRect(sample)) expect(sample.opacity).toBe(0)
      if (sample.opacity > 0) expect(sample.centerX).toBeGreaterThan(sample.rect.right)
      expect(sample.opacity).toBeGreaterThanOrEqual(previousOpacity)
      if (sample.opacity > 0 && sample.opacity < 1) sawRamp = true
      previousOpacity = sample.opacity
    }

    expect(sawRamp).toBe(true)
    expect(samples.at(-1)?.opacity).toBe(1)
    expect(samples.some(sample => insideRect(sample))).toBe(true)
  })

  test('reduced motion takes the final pose immediately', () => {
    for (const p of [0, 0.5, 0.95])
      expect(getExpandFavoritesPose(p, flight, compactGeometry, true)).toEqual({
        opacity: 1,
        translateX: 0,
      })
  })
})

describe('getExpandFavoritesPose — wide layout', () => {
  const flight = getExpandTitleFlightFromChannels(wideGeometry)
  const restLeft = restLeftOf(flight)
  const restCenter = restLeft + FAVORITE_CLUSTER_WIDTH / 2

  test('mirrors the slide, hidden-before-window and cleared-before-visible rules', () => {
    expect(getExpandFavoritesPose(0, flight, wideGeometry).opacity).toBe(0)
    expect(getExpandFavoritesPose(PROGRESS_START, flight, wideGeometry).opacity).toBe(0)
    expect(getExpandFavoritesPose(1, flight, wideGeometry)).toEqual({ opacity: 1, translateX: 0 })
    expect(clusterCenterAt(PROGRESS_START, flight, wideGeometry).centerX).toBeCloseTo(
      restCenter - FAVORITE_CLUSTER_WIDTH,
      6,
    )

    const samples = sampleWindow(flight, wideGeometry)
    let previousOpacity = 0
    for (const sample of samples) {
      if (sample.opacity > 0) expect(sample.centerX).toBeGreaterThan(sample.rect.right)
      expect(sample.opacity).toBeGreaterThanOrEqual(previousOpacity)
      previousOpacity = sample.opacity
    }
    expect(samples.at(-1)?.opacity).toBe(1)
  })
})

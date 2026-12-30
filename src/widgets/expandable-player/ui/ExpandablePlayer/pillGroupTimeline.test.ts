import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { makeMutable } from 'react-native-reanimated'
import { getExpandArtworkLocalPose } from '../../lib/expandArtworkLocalPose'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { getMiniPlayerGeometry } from '../../lib/getMiniPlayerGeometry'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getLocalExpandTitlePose } from './expandTitleLocalPose'
import { getLocalExpandTransportPose } from './expandTransportLocalPose'
import { getExpandArtworkFlightFromChannels } from './getExpandArtworkFlightFromChannels'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getExpandTransportFlightFromChannels } from './getExpandTransportFlightFromChannels'

const makeGeometry = (barProgress = 0): ExpandFlightGeometry => ({
  barProgress: makeMutable(barProgress),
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

const pillAt = (barProgress: number) =>
  getMiniPlayerGeometry({
    barProgress,
    contentWidth: 400,
    fullScreenHeight: 800,
    isWideLayout: false,
    screenWidth: 400,
    tabBarHeight: 98,
    wideBottomInset: 20,
  })

interface ScreenPoint {
  x: number
  y: number
}

const screenPositionsAt = (geometry: ExpandFlightGeometry, progress: number) => {
  const artwork = getExpandArtworkFlightFromChannels(geometry)
  const title = getExpandTitleFlightFromChannels(geometry)
  const transport = getExpandTransportFlightFromChannels(geometry)
  const transform = getContainerTransformStyle(progress, geometry)
  const tx = transform[0].translateX
  const ty = transform[1].translateY
  const sx = transform[2].scaleX
  const sy = transform[3].scaleY
  const coverLocal = getExpandArtworkLocalPose(progress, artwork, geometry)
  const titleLocal = getLocalExpandTitlePose(progress, title, geometry)
  const transportLocal = getLocalExpandTransportPose(progress, transport, geometry)

  const cover = {
    x: tx + sx * (artwork.endCenterX + coverLocal.translateX),
    y: ty + sy * (artwork.endCenterY + coverLocal.translateY),
  }
  const titleLeft = tx + sx * (title.fullRect.left + titleLocal.translateX)
  const titleTop = ty + sy * (title.fullRect.top + titleLocal.translateY)
  const titleWidth = title.fullRect.width * titleLocal.clipScaleX * sx
  const titleHeight = title.fullRect.height * titleLocal.clipScaleY * sy
  const titleCenter = {
    x: titleLeft + titleWidth / 2,
    y: titleTop + titleHeight / 2,
  }
  const play = {
    x: tx + sx * (transport.full.play.centerX + transportLocal.play.translateX),
    y: ty + sy * (transport.full.play.centerY + transportLocal.play.translateY),
  }

  return {
    artwork,
    cover,
    play,
    title: titleCenter,
    titleFlight: title,
    transport,
  } as {
    artwork: ReturnType<typeof getExpandArtworkFlightFromChannels>
    cover: ScreenPoint
    play: ScreenPoint
    title: ScreenPoint
    titleFlight: ReturnType<typeof getExpandTitleFlightFromChannels>
    transport: ReturnType<typeof getExpandTransportFlightFromChannels>
  }
}

const NEAR_REST_STEPS = [0.05, 0.08, 0.1, 0.14, 0.18, 0.2]

const delta = (from: ScreenPoint, to: ScreenPoint): ScreenPoint => ({
  x: to.x - from.x,
  y: to.y - from.y,
})

describe('pill row group — cover, title and transport move together near the pill', () => {
  test.each([0, 1])(
    'moves with identical per-frame deltas through the last 20%% of the flight (barProgress %p)',
    barProgress => {
      const geometry = makeGeometry(barProgress)
      const pill = pillAt(barProgress)
      const pillCenterY = pill.top + pill.height / 2

      let previous = screenPositionsAt(geometry, NEAR_REST_STEPS[0])
      for (const p of NEAR_REST_STEPS.slice(1)) {
        const current = screenPositionsAt(geometry, p)
        const coverDelta = delta(previous.cover, current.cover)
        const titleDelta = delta(previous.title, current.title)
        const playDelta = delta(previous.play, current.play)

        expect(coverDelta.x).toBeCloseTo(titleDelta.x, 6)
        expect(coverDelta.x).toBeCloseTo(playDelta.x, 6)
        expect(coverDelta.y).toBeCloseTo(titleDelta.y, 6)
        expect(coverDelta.y).toBeCloseTo(playDelta.y, 6)
        // The group is rigid on the pill row while it is in the locked window.
        expect(current.cover.y).toBeCloseTo(current.title.y, 6)
        expect(current.cover.y).toBeCloseTo(current.play.y, 6)
        expect(current.cover.y).toBeCloseTo(pillCenterY, 6)
        previous = current
      }
    },
  )

  test('breaks the lock smoothly after the near-rest window and lands on the fullscreen slots', () => {
    const geometry = makeGeometry(0)
    const pill = pillAt(0)
    const positionsAtRest = screenPositionsAt(geometry, 0)

    expect(positionsAtRest.cover.y).toBeCloseTo(pill.top + pill.height / 2, 6)
    expect(positionsAtRest.title.y).toBeCloseTo(pill.top + pill.height / 2, 6)
    expect(positionsAtRest.play.y).toBeCloseTo(pill.top + pill.height / 2, 6)

    const before = screenPositionsAt(geometry, 0.2)
    const after = screenPositionsAt(geometry, 0.22)
    expect(Math.abs(after.cover.y - before.cover.y)).toBeLessThan(30)
    expect(Math.abs(after.title.y - before.title.y)).toBeLessThan(30)
    expect(Math.abs(after.play.y - before.play.y)).toBeLessThan(30)

    const full = screenPositionsAt(geometry, 1)
    expect(full.cover.x).toBeCloseTo(full.artwork.endCenterX, 6)
    expect(full.cover.y).toBeCloseTo(full.artwork.endCenterY, 6)
    expect(full.title.x).toBeCloseTo(
      full.titleFlight.fullRect.left + full.titleFlight.fullRect.width / 2,
      6,
    )
    expect(full.title.y).toBeCloseTo(
      full.titleFlight.fullRect.top + full.titleFlight.fullRect.height / 2,
      6,
    )
    expect(full.play.x).toBeCloseTo(full.transport.full.play.centerX, 6)
    expect(full.play.y).toBeCloseTo(full.transport.full.play.centerY, 6)
  })

  test('shifts cover, title and transport by the same pill tuck offset', () => {
    const geometry = makeGeometry(0)
    const tuck = 96
    const artwork = getExpandArtworkFlightFromChannels(geometry)
    const title = getExpandTitleFlightFromChannels(geometry)
    const transport = getExpandTransportFlightFromChannels(geometry)
    const transform = getContainerTransformStyle(0.05, geometry)
    const [, { translateY }, , { scaleY }] = transform

    const coverRest = getExpandArtworkLocalPose(0.05, artwork, geometry, false, 0)
    const coverTucked = getExpandArtworkLocalPose(0.05, artwork, geometry, false, tuck)
    const titleRest = getLocalExpandTitlePose(0.05, title, geometry, false, 0)
    const titleTucked = getLocalExpandTitlePose(0.05, title, geometry, false, tuck)
    const transportRest = getLocalExpandTransportPose(0.05, transport, geometry, false, 0)
    const transportTucked = getLocalExpandTransportPose(0.05, transport, geometry, false, tuck)

    expect(scaleY * (coverTucked.translateY - coverRest.translateY)).toBeCloseTo(tuck, 9)
    expect(scaleY * (titleTucked.translateY - titleRest.translateY)).toBeCloseTo(tuck, 9)
    expect(scaleY * (transportTucked.play.translateY - transportRest.play.translateY)).toBeCloseTo(
      tuck,
      9,
    )
    expect(translateY).toBeDefined()
  })
})

describe('pill row group — single term sources', () => {
  const read = (file: string) => readFileSync(join(__dirname, file), 'utf8')

  test('every persistent pill layer reads the one shared tuck offset helper', () => {
    for (const file of [
      'usePersistentCoverPoseStyle.ts',
      'usePersistentTransportStyle.ts',
      'useTitleQueuePose.ts',
    ])
      expect(read(file)).toContain('getPillTuckScreenY(')
  })

  test('every persistent pill pose shares the one group reveal source', () => {
    for (const file of [
      '../../lib/expandArtworkLocalPose.ts',
      'expandTitleLocalPose.ts',
      'expandTransportLocalPose.ts',
    ])
      expect(read(file)).toContain('getPillGroupReveal(')
  })
})

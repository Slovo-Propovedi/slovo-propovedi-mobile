import { makeMutable } from 'react-native-reanimated'
import { MIN_TOUCH_TARGET, PLAYER_SIZES } from 'shared/ui/theme'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { PLAYER_ROWS_GAP } from '../FullscreenContent/expandedControlsStyles'
import { getExpandActionsPose } from './expandActionsPose'
import { getExpandTransportPose } from './expandTransportPose'
import { getExpandTransportFlightFromChannels } from './getExpandTransportFlightFromChannels'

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

const QUEUE_START = 0.9
const QUEUE_END = 0.95
const PLAY_HALF = PLAYER_SIZES.fullscreenPlaySize / 2
const ROW_HEIGHT = Math.max(PLAYER_SIZES.fullscreenPlaySize, MIN_TOUCH_TARGET)
const ACTIONS_CENTER_DROP = ROW_HEIGHT / 2 + PLAYER_ROWS_GAP + MIN_TOUCH_TARGET / 2
const SAMPLES = 100

const compactGeometry = makeGeometry()
const wideGeometry = makeGeometry({
  contentWidthShared: makeMutable(1024),
  fullScreenHeightShared: makeMutable(768),
  screenWidthShared: makeMutable(1024),
})

type Channels = ExpandFlightGeometry

const screenState = (
  p: number,
  geometry: Channels,
  kind: 'menu' | 'queue' | 'repeat',
  pose: ReturnType<typeof getExpandActionsPose>,
) => {
  const flight = getExpandTransportFlightFromChannels(geometry)
  const [{ translateX: cTx }, { translateY: cTy }, { scaleX }, { scaleY }] =
    getContainerTransformStyle(p, geometry)
  const height = geometry.fullScreenHeightShared.value
  const centerX = flight.full.play.centerX
  const sideOffset = flight.full.next.centerX - centerX
  const restCenterY = flight.full.play.centerY + ACTIONS_CENTER_DROP
  const restScreenY = cTy + scaleY * height + restCenterY - height
  const slotX =
    kind === 'repeat' ? centerX - sideOffset : kind === 'menu' ? centerX + sideOffset : centerX
  const slot = pose[kind]

  return {
    centerX: cTx + scaleX * (slotX + slot.translateX),
    centerY: restScreenY + slot.translateY,
    opacity: slot.opacity,
    queueCenterX: cTx + scaleX * (centerX + pose.queue.translateX),
    scaleX: scaleX * slot.scaleX,
    scaleY: slot.scaleY,
    slot,
    slotCenterX: cTx + scaleX * centerX,
  }
}

const sampleRange = (
  from: number,
  to: number,
  geometry: Channels,
  kind: 'menu' | 'queue' | 'repeat',
) => {
  const flight = getExpandTransportFlightFromChannels(geometry)
  const samples = []
  for (let step = 0; step <= SAMPLES; step += 1) {
    const p = from + ((to - from) * step) / SAMPLES
    const pose = getExpandActionsPose(p, flight, geometry)
    const play = getExpandTransportPose(p, flight).play
    samples.push({ p, play, state: screenState(p, geometry, kind, pose) })
  }

  return samples
}

describe('getExpandActionsPose — queue emergence', () => {
  const flight = getExpandTransportFlightFromChannels(compactGeometry)

  test('keeps every action button hidden before play lands', () => {
    for (const p of [0, 0.5, 0.85, QUEUE_START]) {
      const pose = getExpandActionsPose(p, flight, compactGeometry)
      expect(pose.queue.opacity).toBe(0)
      expect(pose.repeat.opacity).toBe(0)
      expect(pose.menu.opacity).toBe(0)
    }
  })

  test('starts the queue at the landed play position, small, and lands on its slot by 0.95', () => {
    const samples = sampleRange(QUEUE_START, QUEUE_END, compactGeometry, 'queue')
    const start = samples[0]
    const end = samples.at(-1)

    expect(start.state.centerX).toBeCloseTo(flight.full.play.centerX, 5)
    expect(start.state.centerY).toBeCloseTo(flight.full.play.centerY, 5)
    expect(start.state.scaleX).toBeCloseTo(0.5, 6)
    expect(start.state.scaleY).toBeCloseTo(0.5, 6)
    expect(start.state.opacity).toBe(0)
    expect(end?.state.centerX).toBeCloseTo(flight.full.play.centerX, 5)
    expect(end?.state.opacity).toBe(1)
    expect(end?.state.scaleX).toBeCloseTo(1, 6)
    expect(end?.state.scaleY).toBeCloseTo(1, 6)
    expect(end?.state.slot.translateX).toBeCloseTo(0, 9)
    expect(end?.state.slot.translateY).toBeCloseTo(0, 9)
  })

  test('never shows the queue while its centre sits inside the play button rect', () => {
    const samples = sampleRange(QUEUE_START, QUEUE_END, compactGeometry, 'queue')
    let previousOpacity = 0
    let sawRamp = false

    for (const { play, state } of samples) {
      const half = PLAY_HALF * play.scale
      const inside =
        Math.abs(state.centerX - play.centerX) < half &&
        Math.abs(state.centerY - play.centerY) < half
      if (inside) expect(state.opacity).toBe(0)
      if (state.opacity > 0) expect(state.centerY - play.centerY).toBeGreaterThan(half)
      expect(state.opacity).toBeGreaterThanOrEqual(previousOpacity)
      if (state.opacity > 0 && state.opacity < 1) sawRamp = true
      previousOpacity = state.opacity
    }

    expect(sawRamp).toBe(true)
  })

  test('mirrors the queue emergence on the wide layout', () => {
    const samples = sampleRange(QUEUE_START, QUEUE_END, wideGeometry, 'queue')
    const start = samples[0]
    const end = samples.at(-1)
    const wideFlight = getExpandTransportFlightFromChannels(wideGeometry)

    expect(wideFlight.wide).toBe(true)
    expect(start.state.centerX).toBeCloseTo(wideFlight.full.play.centerX, 5)
    expect(start.state.centerY).toBeCloseTo(wideFlight.full.play.centerY, 5)
    expect(start.state.opacity).toBe(0)
    expect(end?.state.opacity).toBe(1)
    expect(end?.state.scaleY).toBeCloseTo(1, 6)
  })
})

describe('getExpandActionsPose — sides spread', () => {
  const flight = getExpandTransportFlightFromChannels(compactGeometry)

  test('starts repeat and menu at the queue slot, hidden, and lands them on their slots at p = 1', () => {
    for (const kind of ['repeat', 'menu'] as const) {
      const start = screenState(
        QUEUE_END,
        compactGeometry,
        kind,
        getExpandActionsPose(QUEUE_END, flight, compactGeometry),
      )
      const final = screenState(
        1,
        compactGeometry,
        kind,
        getExpandActionsPose(1, flight, compactGeometry),
      )
      const queueFinal = screenState(
        1,
        compactGeometry,
        'queue',
        getExpandActionsPose(1, flight, compactGeometry),
      )

      expect(start.centerX).toBeCloseTo(start.slotCenterX, 5)
      expect(start.opacity).toBe(0)
      expect(final.opacity).toBe(1)
      expect(final.slot.translateX).toBeCloseTo(0, 9)
      expect(final.centerY).toBeCloseTo(queueFinal.centerY, 6)
    }
  })

  test('spreads repeat left and menu right symmetrically, opaque only after clearing the queue slot', () => {
    const samples = []
    for (const kind of ['repeat', 'menu'] as const) {
      const kindSamples = sampleRange(QUEUE_END, 1, compactGeometry, kind)
      let previousOpacity = 0
      let sawRamp = false

      for (const { state } of kindSamples) {
        const horizontalDistance = Math.abs(state.centerX - state.slotCenterX)
        if (horizontalDistance <= PLAY_HALF) expect(state.opacity).toBe(0)
        if (state.opacity > 0) expect(horizontalDistance).toBeGreaterThan(PLAY_HALF)
        expect(state.opacity).toBeGreaterThanOrEqual(previousOpacity)
        if (state.opacity > 0 && state.opacity < 1) sawRamp = true
        previousOpacity = state.opacity
      }

      expect(sawRamp).toBe(true)
      expect(kindSamples.at(-1)?.state.opacity).toBe(1)
      samples.push(kindSamples)
    }

    for (let index = 0; index < samples[0].length; index += 1) {
      const repeatState = samples[0][index].state
      const menuState = samples[1][index].state
      const leftOffset = repeatState.slotCenterX - repeatState.centerX
      const rightOffset = menuState.centerX - menuState.slotCenterX

      expect(leftOffset).toBeCloseTo(rightOffset, 6)
    }
  })

  test('mirrors the sides spread on the wide layout', () => {
    for (const kind of ['repeat', 'menu'] as const) {
      const samples = sampleRange(QUEUE_END, 1, wideGeometry, kind)

      expect(samples[0].state.opacity).toBe(0)
      expect(samples.at(-1)?.state.opacity).toBe(1)
    }
  })

  test('reduced motion lands the whole row immediately', () => {
    for (const p of [0, 0.5, 0.97]) {
      const pose = getExpandActionsPose(p, flight, compactGeometry, true)
      for (const kind of ['menu', 'queue', 'repeat'] as const)
        expect(pose[kind]).toEqual({
          opacity: 1,
          scaleX: 1,
          scaleY: 1,
          translateX: 0,
          translateY: 0,
        })
    }
  })
})

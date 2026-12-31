import { makeMutable } from 'react-native-reanimated'
import { APP_MAX_CONTENT_WIDTH } from 'shared/ui/layout'
import { INDENTS, MIN_TOUCH_TARGET, PLAYER_SIZES } from 'shared/ui/theme'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { getMiniPlayerGeometry } from '../../lib/getMiniPlayerGeometry'
import { blendPillGroupValue, getPillGroupReveal } from '../../lib/pillGroupPose'
import {
  getWideFullscreenColumnWidth,
  getWidePlayerComposition,
} from '../../lib/wideFullscreenPlayerLayout'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { PLAYER_ROWS_GAP } from '../FullscreenContent/expandedControlsStyles'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getExpandTitleEase, getExpandTitleScaleEase } from './expandTitleEase'
import { getLocalExpandTransportPose } from './expandTransportLocalPose'
import { getExpandTransportPose, TRANSPORT_FLIGHT_END } from './expandTransportPose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getExpandTransportFlightFromChannels } from './getExpandTransportFlightFromChannels'
import { getFullscreenTransportGeometry } from './getFullscreenTransportGeometry'
import {
  MINI_ARTWORK_SIZE,
  MINI_CONTENT_SIDE_INSET,
  MINI_EXPANDED_TRANSPORT_RIGHT_INSET,
  MINI_PLAY_GLYPH_SIZE,
  MINI_WIDE_CONTROL_GAP,
} from './miniStyles'
import {
  MINI_WIDE_ACTION_BOX_SIZE,
  MINI_WIDE_PLAY_GLYPH_SIZE,
  MINI_WIDE_TRANSPORT_WIDTH,
  WIDE_SKIP_GLYPH_SIZE,
} from './miniWideStyles'
import { solveTransportWaitProgress } from './solveTransportWaitProgress'

const COMPACT_WIDTH = 400
const COMPACT_HEIGHT = 800
const WIDE_WIDTH = 1024
const WIDE_HEIGHT = 768
const TAB_BAR_HEIGHT = 98
const BOTTOM_INSET = 20
const TUCK_Y = 12
const EPSILON = 1e-6

const makeGeometry = (overrides: Partial<ExpandFlightGeometry> = {}): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(COMPACT_WIDTH),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(COMPACT_HEIGHT),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(COMPACT_WIDTH),
  tabBarHeightShared: makeMutable(TAB_BAR_HEIGHT),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(BOTTOM_INSET),
  ...overrides,
})

const compactGeometry = (barProgress = 0, nonTouch = false) =>
  makeGeometry({ barProgress: makeMutable(barProgress), nonTouch })

const wideGeometry = () =>
  makeGeometry({
    contentWidthShared: makeMutable(WIDE_WIDTH),
    fullScreenHeightShared: makeMutable(WIDE_HEIGHT),
    screenWidthShared: makeMutable(WIDE_WIDTH),
  })

const compactPill = (barProgress = 0) =>
  getMiniPlayerGeometry({
    barProgress,
    contentWidth: COMPACT_WIDTH,
    fullScreenHeight: COMPACT_HEIGHT,
    isWideLayout: false,
    screenWidth: COMPACT_WIDTH,
    tabBarHeight: TAB_BAR_HEIGHT,
    wideBottomInset: BOTTOM_INSET,
  })

const widePill = () =>
  getMiniPlayerGeometry({
    barProgress: 0,
    contentWidth: WIDE_WIDTH,
    fullScreenHeight: WIDE_HEIGHT,
    isWideLayout: true,
    screenWidth: WIDE_WIDTH,
    tabBarHeight: TAB_BAR_HEIGHT,
    wideBottomInset: BOTTOM_INSET,
  })

const compactPlaySlot = (barProgress = 0, nonTouch = false) => {
  const pill = compactPill(barProgress)
  const paddingRight =
    barProgress >= 0.5 ? MINI_CONTENT_SIDE_INSET : MINI_EXPANDED_TRANSPORT_RIGHT_INSET
  const expandWidth = nonTouch ? MINI_ARTWORK_SIZE + INDENTS.lowest : 0

  return {
    centerX: pill.left + pill.width - paddingRight - expandWidth - MINI_ARTWORK_SIZE / 2,
    centerY: pill.top + pill.height / 2,
  }
}

const wideTrioSlots = () => {
  const pill = widePill()
  const controlsLeft =
    pill.left + MINI_CONTENT_SIDE_INSET + MINI_WIDE_ACTION_BOX_SIZE + MINI_WIDE_CONTROL_GAP
  const step = MIN_TOUCH_TARGET
  const start = controlsLeft + step / 2

  return {
    next: { centerX: start + step * 2, centerY: pill.top + pill.height / 2 },
    play: { centerX: start + step, centerY: pill.top + pill.height / 2 },
    prev: { centerX: start, centerY: pill.top + pill.height / 2 },
  }
}

const expectedFullGeometry = (screenWidth: number, height: number) => {
  const gutter = 32
  const parentWidth = screenWidth - gutter * 2
  const contentWidth =
    APP_MAX_CONTENT_WIDTH == null ? parentWidth : Math.min(parentWidth, APP_MAX_CONTENT_WIDTH)
  const centerX = gutter + parentWidth / 2
  const rowHeight = Math.max(PLAYER_SIZES.fullscreenPlaySize, MIN_TOUCH_TARGET)
  const playCenterY = height - BOTTOM_INSET - MIN_TOUCH_TARGET - PLAYER_ROWS_GAP - rowHeight / 2
  const sideOffset =
    PLAYER_SIZES.fullscreenPlaySize / 2 +
    PLAYER_SIZES.fullscreenPlayMargin +
    PLAYER_SIZES.fullscreenSideMargin +
    PLAYER_SIZES.fullscreenControlSize / 2

  return { centerX, contentLeft: gutter, contentWidth, playCenterY, sideOffset }
}

const titleTopAt = (
  progress: number,
  titleFlight = undefined as ReturnType<typeof getExpandTitleFlightFromChannels> | undefined,
  geometry?: ExpandFlightGeometry,
) => {
  const flight = titleFlight ?? (geometry && getExpandTitleFlightFromChannels(geometry))
  if (!flight) throw new Error('title flight required')
  const t = getExpandTitleEase(progress)
  const s = getExpandTitleScaleEase(progress)
  const miniCenter = flight.miniRect.top + flight.miniRect.height / 2
  const fullCenter = flight.fullRect.top + flight.fullRect.height / 2
  const centerY = miniCenter + (fullCenter - miniCenter) * t
  const height = flight.miniRect.height + (flight.fullRect.height - flight.miniRect.height) * s

  return centerY - height / 2
}

describe('getFullscreenTransportGeometry', () => {
  test('derives the fullscreen row centre, row top and side offset from layout constants', () => {
    const geometry = getFullscreenTransportGeometry({
      bottomInset: BOTTOM_INSET,
      fullScreenHeight: COMPACT_HEIGHT,
      insetsLeft: 0,
      insetsRight: 0,
      screenWidth: COMPACT_WIDTH,
    })
    const expected = expectedFullGeometry(COMPACT_WIDTH, COMPACT_HEIGHT)

    expect(geometry.centerX).toBeCloseTo(expected.centerX, 9)
    expect(geometry.contentLeft).toBeCloseTo(expected.contentLeft, 9)
    expect(geometry.contentWidth).toBeCloseTo(expected.contentWidth, 9)
    expect(geometry.playCenterY).toBeCloseTo(expected.playCenterY, 9)
    expect(geometry.sideOffset).toBeCloseTo(expected.sideOffset, 9)
  })

  test('caps the wide transport row at the dynamic column beside the queue panel', () => {
    const WIDE_INSET = 12
    const geometry = getFullscreenTransportGeometry({
      bottomInset: BOTTOM_INSET,
      fullScreenHeight: WIDE_HEIGHT,
      insetsLeft: WIDE_INSET,
      insetsRight: 0,
      screenWidth: WIDE_WIDTH,
      wide: true,
    })
    const gutter = 32
    const columnWidth = getWideFullscreenColumnWidth(WIDE_WIDTH)
    const parentWidth = WIDE_WIDTH - (gutter + WIDE_INSET) - gutter
    const expectedLeft = gutter + WIDE_INSET + (parentWidth - columnWidth) / 2

    expect(geometry.contentWidth).toBe(columnWidth)
    expect(geometry.contentLeft).toBeCloseTo(expectedLeft, 9)
    expect(geometry.centerX).toBeCloseTo(expectedLeft + columnWidth / 2, 9)
  })

  test.each([1440, 2560])(
    '%i: wide transport row is window-aligned with the composition offset and lands the flight trio',
    screenWidth => {
      const screenHeight = 900
      const offsetX = getWidePlayerComposition(screenWidth).offsetX
      const geometry = makeGeometry({
        contentWidthShared: makeMutable(screenWidth),
        fullScreenHeightShared: makeMutable(screenHeight),
        screenWidthShared: makeMutable(screenWidth),
      })
      const middleAreaHeight = getFullscreenMiddleArea(
        { height: screenHeight, width: screenWidth },
        BOTTOM_INSET,
        1,
      ).height
      const fit = getFullscreenArtworkFit({
        fontScale: 1,
        insetsLeft: 0,
        insetsRight: 0,
        insetsTop: 0,
        middleAreaHeight,
        wide: true,
        width: screenWidth,
      })
      const transport = getFullscreenTransportGeometry({
        bottomInset: BOTTOM_INSET,
        fullScreenHeight: screenHeight,
        insetsLeft: 0,
        insetsRight: 0,
        screenWidth,
        wide: true,
      })
      const flight = getExpandTransportFlightFromChannels(geometry)

      expect(offsetX).toBeGreaterThan(0)
      expect(transport.contentLeft).toBeCloseTo(fit.titleSlotLeft + offsetX, 9)
      expect(transport.centerX).toBeCloseTo(
        fit.titleSlotLeft + offsetX + transport.contentWidth / 2,
        9,
      )
      expect(flight.full.play.centerX).toBeCloseTo(transport.centerX, 9)
      expect(flight.full.play.centerY).toBeCloseTo(transport.playCenterY, 9)
      expect(flight.full.prev.centerX).toBeCloseTo(transport.centerX - transport.sideOffset, 9)
      expect(flight.full.next.centerX).toBeCloseTo(transport.centerX + transport.sideOffset, 9)
    },
  )
})

describe('getExpandTransportFlightFromChannels — rest parity with the retired mini transport', () => {
  test('compact touch play rests exactly on the mini play slot at the mini glyph scale', () => {
    const geometry = compactGeometry(0, false)
    const flight = getExpandTransportFlightFromChannels(geometry)
    const slot = compactPlaySlot(0, false)

    expect(flight.mini.play.centerX).toBeCloseTo(slot.centerX, 9)
    expect(flight.mini.play.centerY).toBeCloseTo(slot.centerY, 9)
    expect(flight.mini.play.scale).toBeCloseTo(
      MINI_PLAY_GLYPH_SIZE / PLAYER_SIZES.fullscreenPlaySize,
      9,
    )
  })

  test('compact collapsed bar tracks the narrower pill and collapsed padding', () => {
    const geometry = compactGeometry(1, false)
    const flight = getExpandTransportFlightFromChannels(geometry)
    const slot = compactPlaySlot(1, false)

    expect(flight.mini.play.centerX).toBeCloseTo(slot.centerX, 9)
    expect(flight.mini.play.centerY).toBeCloseTo(slot.centerY, 9)
    expect(flight.mini.play.scale).toBeCloseTo(
      MINI_PLAY_GLYPH_SIZE / PLAYER_SIZES.fullscreenPlaySize,
      9,
    )
  })

  test('compact non-touch reserves the expand chevron to the right of play', () => {
    const geometry = compactGeometry(0, true)
    const flight = getExpandTransportFlightFromChannels(geometry)
    const slot = compactPlaySlot(0, true)

    expect(flight.mini.play.centerX).toBeCloseTo(slot.centerX, 9)
  })

  test('wide trio rests on the wide pill transport slots with the wide glyph scales', () => {
    const geometry = wideGeometry()
    const flight = getExpandTransportFlightFromChannels(geometry)
    const slots = wideTrioSlots()
    const widePlayScale = MINI_WIDE_PLAY_GLYPH_SIZE / PLAYER_SIZES.fullscreenPlaySize
    const wideSideScale = WIDE_SKIP_GLYPH_SIZE / PLAYER_SIZES.fullscreenControlSize

    expect(flight.mini.play.centerX).toBeCloseTo(slots.play.centerX, 9)
    expect(flight.mini.play.centerY).toBeCloseTo(slots.play.centerY, 9)
    expect(flight.mini.play.scale).toBeCloseTo(widePlayScale, 9)
    expect(flight.mini.prev.centerX).toBeCloseTo(slots.prev.centerX, 9)
    expect(flight.mini.prev.centerY).toBeCloseTo(slots.prev.centerY, 9)
    expect(flight.mini.prev.scale).toBeCloseTo(wideSideScale, 9)
    expect(flight.mini.next.centerX).toBeCloseTo(slots.next.centerX, 9)
    expect(flight.mini.next.centerY).toBeCloseTo(slots.next.centerY, 9)
    expect(flight.mini.next.scale).toBeCloseTo(wideSideScale, 9)
    expect(MINI_WIDE_TRANSPORT_WIDTH).toBe(MIN_TOUCH_TARGET * 3)
  })
})

describe('getExpandTransportPose — rest, final and stages', () => {
  test('compact rest shows only the play at the mini slot and hides prev/next under it', () => {
    const geometry = compactGeometry(0, false)
    const flight = getExpandTransportFlightFromChannels(geometry)
    const pose = getExpandTransportPose(0, flight)
    const slot = compactPlaySlot(0, false)

    expect(pose.play).toEqual({
      centerX: slot.centerX,
      centerY: slot.centerY,
      opacity: 1,
      scale: MINI_PLAY_GLYPH_SIZE / PLAYER_SIZES.fullscreenPlaySize,
    })
    expect(pose.prev).toEqual({
      centerX: slot.centerX,
      centerY: slot.centerY,
      opacity: 0,
      scale: 1,
    })
    expect(pose.next).toEqual({
      centerX: slot.centerX,
      centerY: slot.centerY,
      opacity: 0,
      scale: 1,
    })
  })

  test('fullscreen rest puts the whole trio on the fullscreen row slots at identity scale', () => {
    for (const geometry of [compactGeometry(0), wideGeometry()]) {
      const flight = getExpandTransportFlightFromChannels(geometry)
      const pose = getExpandTransportPose(1, flight)
      const full = expectedFullGeometry(
        geometry.screenWidthShared.value,
        geometry.fullScreenHeightShared.value,
      )

      expect(pose.play).toEqual({
        centerX: full.centerX,
        centerY: full.playCenterY,
        opacity: 1,
        scale: 1,
      })
      expect(pose.prev).toEqual({
        centerX: full.centerX - full.sideOffset,
        centerY: full.playCenterY,
        opacity: 1,
        scale: 1,
      })
      expect(pose.next).toEqual({
        centerX: full.centerX + full.sideOffset,
        centerY: full.playCenterY,
        opacity: 1,
        scale: 1,
      })
    }
  })

  test('wide rest puts each button on its own wide pill slot, not stacked on play', () => {
    const geometry = wideGeometry()
    const flight = getExpandTransportFlightFromChannels(geometry)
    const slots = wideTrioSlots()
    const pose = getExpandTransportPose(0, flight)
    const sideScale = WIDE_SKIP_GLYPH_SIZE / PLAYER_SIZES.fullscreenControlSize
    const playScale = MINI_WIDE_PLAY_GLYPH_SIZE / PLAYER_SIZES.fullscreenPlaySize

    expect(pose.prev).toEqual({ ...slots.prev, opacity: 1, scale: sideScale })
    expect(pose.play).toEqual({ ...slots.play, opacity: 1, scale: playScale })
    expect(pose.next).toEqual({ ...slots.next, opacity: 1, scale: sideScale })
    // The trio must never overlap: each glyph has its own fixed three-slot column.
    expect(pose.prev.centerX).toBeLessThan(pose.play.centerX)
    expect(pose.play.centerX).toBeLessThan(pose.next.centerX)
  })

  test('wide rest shows all three buttons throughout the flight', () => {
    const geometry = wideGeometry()
    const flight = getExpandTransportFlightFromChannels(geometry)

    for (const p of [0, 0.2, 0.5, 0.8, 0.95, 1]) {
      const pose = getExpandTransportPose(p, flight)

      expect(pose.prev.opacity).toBe(1)
      expect(pose.play.opacity).toBe(1)
      expect(pose.next.opacity).toBe(1)
    }
  })
})

describe('solveTransportWaitProgress', () => {
  test('is the progress where the title top reaches the play rest vertical centre', () => {
    for (const geometry of [compactGeometry(1), wideGeometry()]) {
      const flight = getExpandTransportFlightFromChannels(geometry)
      const titleFlight = getExpandTitleFlightFromChannels(geometry)
      const wait = solveTransportWaitProgress(flight)
      const playCenterY = flight.full.play.centerY

      expect(wait).toBeGreaterThan(0)
      expect(wait).toBeLessThan(TRANSPORT_FLIGHT_END)
      expect(titleTopAt(wait, titleFlight)).toBeCloseTo(playCenterY, 6)
      expect(titleTopAt(wait - EPSILON, titleFlight)).toBeGreaterThan(playCenterY)
      expect(titleTopAt(wait + EPSILON, titleFlight)).toBeLessThanOrEqual(playCenterY)
    }
  })

  test('matches the closed-form inversion of the fast title ease when the crossing is early', () => {
    const geometry = compactGeometry(1)
    const flight = getExpandTransportFlightFromChannels(geometry)
    const titleFlight = getExpandTitleFlightFromChannels(geometry)
    const playCenterY = flight.full.play.centerY
    const miniCenter = titleFlight.miniRect.top + titleFlight.miniRect.height / 2
    const fullCenter = titleFlight.fullRect.top + titleFlight.fullRect.height / 2
    const tStar = (playCenterY - titleFlight.miniRect.top) / (fullCenter - miniCenter)
    const expected = tStar / 1.25

    expect(expected).toBeLessThan(0.7)
    expect(solveTransportWaitProgress(flight)).toBeCloseTo(expected, 9)
  })

  test('returns 0 when the title already starts above the play centre', () => {
    const geometry = compactGeometry(0)
    const flight = getExpandTransportFlightFromChannels(geometry)
    const aboveFlight = {
      ...flight,
      full: flight.full,
      mini: { ...flight.mini },
      title: flight.title,
    }

    expect(solveTransportWaitProgress(aboveFlight)).toBe(0)
  })

  test('returns 1 when the title never reaches the play centre', () => {
    const geometry = compactGeometry(1)
    const flight = getExpandTransportFlightFromChannels(geometry)
    const unreachable = {
      ...flight,
      title: {
        ...flight.title,
        fullRect: { ...flight.title.fullRect, top: flight.title.fullRect.top + 300 },
        miniRect: { ...flight.title.miniRect, top: flight.title.miniRect.top + 300 },
      },
    }

    expect(solveTransportWaitProgress(unreachable)).toBe(1)
  })
})

describe('transport staged path', () => {
  test('waits, moves vertically, then horizontally, then grows with the title window', () => {
    const geometry = compactGeometry(1)
    const flight = getExpandTransportFlightFromChannels(geometry)
    const wait = solveTransportWaitProgress(flight)
    const mid = (wait + TRANSPORT_FLIGHT_END) / 2
    const rest = flight.mini.play
    const full = flight.full.play

    for (const p of [0, wait / 2, wait]) {
      const pose = getExpandTransportPose(p, flight)

      expect(pose.play.centerX).toBeCloseTo(rest.centerX, 9)
      expect(pose.play.centerY).toBeCloseTo(rest.centerY, 9)
      expect(pose.play.scale).toBeCloseTo(rest.scale, 9)
    }

    const rising = getExpandTransportPose((wait + mid) / 2, flight)

    expect(rising.play.centerX).toBeCloseTo(rest.centerX, 9)
    expect(rising.play.centerY).toBeGreaterThan(full.centerY)
    expect(rising.play.centerY).toBeLessThan(rest.centerY)

    const atMid = getExpandTransportPose(mid, flight)

    expect(atMid.play.centerX).toBeCloseTo(rest.centerX, 9)
    expect(atMid.play.centerY).toBeCloseTo(full.centerY, 9)

    const sliding = getExpandTransportPose((mid + TRANSPORT_FLIGHT_END) / 2, flight)

    expect(sliding.play.centerX).toBeLessThan(rest.centerX)
    expect(sliding.play.centerX).toBeGreaterThan(full.centerX)
    expect(sliding.play.centerY).toBeCloseTo(full.centerY, 9)

    const atEnd = getExpandTransportPose(TRANSPORT_FLIGHT_END, flight)

    expect(atEnd.play.centerX).toBeCloseTo(full.centerX, 9)
    expect(atEnd.play.centerY).toBeCloseTo(full.centerY, 9)
    expect(atEnd.play.scale).toBeCloseTo(rest.scale, 9)

    for (const p of [0.925, 0.95, 0.975]) {
      const pose = getExpandTransportPose(p, flight)

      expect(pose.play.centerX).toBeCloseTo(full.centerX, 9)
      expect(pose.play.centerY).toBeCloseTo(full.centerY, 9)
      expect(pose.play.scale).toBeCloseTo(
        rest.scale + (1 - rest.scale) * getExpandTitleScaleEase(p),
        9,
      )
    }
  })

  test('keeps the motion velocity continuous across every phase boundary', () => {
    const geometry = compactGeometry(1)
    const flight = getExpandTransportFlightFromChannels(geometry)
    const wait = solveTransportWaitProgress(flight)
    const mid = (wait + TRANSPORT_FLIGHT_END) / 2

    const playAt = (p: number) => getExpandTransportPose(p, flight).play
    const velocityBefore = (p: number, axis: 'centerX' | 'centerY' | 'scale') =>
      (playAt(p)[axis] - playAt(p - EPSILON)[axis]) / EPSILON
    const velocityAfter = (p: number, axis: 'centerX' | 'centerY' | 'scale') =>
      (playAt(p + EPSILON)[axis] - playAt(p)[axis]) / EPSILON

    for (const boundary of [wait, mid, TRANSPORT_FLIGHT_END])
      for (const axis of ['centerX', 'centerY', 'scale'] as const) {
        expect(Math.abs(velocityBefore(boundary, axis))).toBeLessThan(1e-2)
        expect(Math.abs(velocityAfter(boundary, axis))).toBeLessThan(1e-2)
        expect(
          Math.abs(velocityBefore(boundary, axis) - velocityAfter(boundary, axis)),
        ).toBeLessThan(1e-2)
      }
  })

  test('mobile prev/next emerge from under the play during the last growth window', () => {
    const geometry = compactGeometry(1)
    const flight = getExpandTransportFlightFromChannels(geometry)
    const fullPlay = flight.full.play
    const full = flight.full

    const atStart = getExpandTransportPose(TRANSPORT_FLIGHT_END, flight)

    expect(atStart.prev.centerX).toBeCloseTo(fullPlay.centerX, 9)
    expect(atStart.next.centerX).toBeCloseTo(fullPlay.centerX, 9)
    expect(atStart.prev.opacity).toBe(0)
    expect(atStart.next.opacity).toBe(0)

    const atMid = getExpandTransportPose((TRANSPORT_FLIGHT_END + 1) / 2, flight)

    expect(atMid.prev.centerX).toBeLessThan(fullPlay.centerX)
    expect(atMid.prev.centerX).toBeGreaterThan(full.prev.centerX)
    expect(atMid.next.centerX).toBeGreaterThan(fullPlay.centerX)
    expect(atMid.next.centerX).toBeLessThan(full.next.centerX)
    expect(atMid.prev.opacity).toBeCloseTo(0.5, 9)
    expect(atMid.next.opacity).toBeCloseTo(0.5, 9)

    const atEnd = getExpandTransportPose(1, flight)

    expect(atEnd.prev).toEqual({
      centerX: full.prev.centerX,
      centerY: full.prev.centerY,
      opacity: 1,
      scale: 1,
    })
    expect(atEnd.next).toEqual({
      centerX: full.next.centerX,
      centerY: full.next.centerY,
      opacity: 1,
      scale: 1,
    })
  })

  test('wide prev/next ride the same vertical-then-horizontal path at their rest scales', () => {
    const geometry = wideGeometry()
    const flight = getExpandTransportFlightFromChannels(geometry)
    const wait = solveTransportWaitProgress(flight)
    const mid = (wait + TRANSPORT_FLIGHT_END) / 2

    for (const kind of ['prev', 'next'] as const) {
      const rest = flight.mini[kind]
      const full = flight.full[kind]
      const atWait = getExpandTransportPose(wait, flight)[kind]
      const atMid = getExpandTransportPose(mid, flight)[kind]
      const atEnd = getExpandTransportPose(TRANSPORT_FLIGHT_END, flight)[kind]

      expect(atWait.centerX).toBeCloseTo(rest.centerX, 9)
      expect(atWait.centerY).toBeCloseTo(rest.centerY, 9)
      expect(atMid.centerX).toBeCloseTo(rest.centerX, 9)
      expect(atMid.centerY).toBeCloseTo(full.centerY, 9)
      expect(atEnd.centerX).toBeCloseTo(full.centerX, 9)
      expect(atEnd.centerY).toBeCloseTo(full.centerY, 9)
      expect(atEnd.scale).toBeCloseTo(rest.scale, 9)
    }
  })

  test('reduced motion snaps straight from the rest pose to the final pose', () => {
    for (const geometry of [compactGeometry(0), wideGeometry()]) {
      const flight = getExpandTransportFlightFromChannels(geometry)
      const atRest = getExpandTransportPose(0, flight, true)
      const final = getExpandTransportPose(1, flight, true)
      const afterStart = getExpandTransportPose(0.01, flight, true)

      expect(atRest).toEqual(getExpandTransportPose(0, flight))
      expect(afterStart).toEqual(final)
    }
  })
})

describe('getLocalExpandTransportPose', () => {
  test('composes into the container transform and preserves the visual centre and scale', () => {
    for (const geometry of [compactGeometry(1), wideGeometry()]) {
      const flight = getExpandTransportFlightFromChannels(geometry)
      const wait = solveTransportWaitProgress(flight)

      for (const progress of [0, 0.25, wait, 0.5, 0.9, 1]) {
        const screenPose = getExpandTransportPose(progress, flight)
        const restPose = getExpandTransportPose(0, flight)
        const reveal = getPillGroupReveal(progress)
        const localPose = getLocalExpandTransportPose(progress, flight, geometry, false, TUCK_Y)
        const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
          progress,
          geometry,
        )

        for (const kind of ['prev', 'play', 'next'] as const) {
          const full = flight.full[kind]
          const local = localPose[kind]
          const composedCenterX = translateX + scaleX * (full.centerX + local.translateX)
          const composedCenterY = translateY + scaleY * (full.centerY + local.translateY)
          const expectedCenterX = blendPillGroupValue(
            restPose[kind].centerX,
            screenPose[kind].centerX,
            reveal,
          )
          const expectedCenterY =
            blendPillGroupValue(restPose[kind].centerY, screenPose[kind].centerY, reveal) + TUCK_Y
          const expectedScale = blendPillGroupValue(
            restPose[kind].scale,
            screenPose[kind].scale,
            reveal,
          )
          const expectedOpacity = blendPillGroupValue(
            restPose[kind].opacity,
            screenPose[kind].opacity,
            reveal,
          )

          expect(composedCenterX).toBeCloseTo(expectedCenterX, 6)
          expect(composedCenterY).toBeCloseTo(expectedCenterY, 6)
          expect(local.scaleX * scaleX).toBeCloseTo(expectedScale, 6)
          expect(local.scaleY * scaleY).toBeCloseTo(expectedScale, 6)
          expect(local.opacity).toBeCloseTo(expectedOpacity, 6)
        }
      }
    }
  })
})

describe('getLocalExpandTransportPose — wide queue shift', () => {
  test('shifts every transport slot by the wide panel shift', () => {
    const geometry = wideGeometry()
    const flight = getExpandTransportFlightFromChannels(geometry)
    const PANEL_WIDTH = 400
    const retreat = getLocalExpandTransportPose(1, flight, geometry, false, 0)
    const shifted = getLocalExpandTransportPose(1, flight, geometry, false, 0, -PANEL_WIDTH / 2)

    for (const kind of ['prev', 'play', 'next'] as const) {
      expect(shifted[kind].translateX).toBeCloseTo(retreat[kind].translateX - PANEL_WIDTH / 2, 10)
      expect(shifted[kind].translateY).toBe(retreat[kind].translateY)
      expect(shifted[kind].scaleX).toBe(retreat[kind].scaleX)
      expect(shifted[kind].scaleY).toBe(retreat[kind].scaleY)
      expect(shifted[kind].opacity).toBe(retreat[kind].opacity)
    }
  })

  test('keeps the narrow transport unshifted when no shift is passed', () => {
    const geometry = compactGeometry(1)
    const flight = getExpandTransportFlightFromChannels(geometry)

    expect(getLocalExpandTransportPose(1, flight, geometry, false, 0)).toEqual(
      getLocalExpandTransportPose(1, flight, geometry, false, 0, 0),
    )
  })
})

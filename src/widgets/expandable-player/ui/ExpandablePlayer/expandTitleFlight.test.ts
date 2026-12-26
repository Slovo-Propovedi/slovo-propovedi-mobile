import { makeMutable } from 'react-native-reanimated'
import { APP_MAX_CONTENT_WIDTH } from 'shared/ui/layout'
import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { getMiniPlayerGeometry } from '../../lib/getMiniPlayerGeometry'
import { getTrackTextHeight } from '../../lib/trackTextMetrics'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getExpandTitleEase } from './expandTitleEase'
import { getExpandTitlePose, getTitleMarqueeViewportWidth } from './expandTitlePose'
import { getExpandArtworkFlightFromChannels } from './getExpandArtworkFlightFromChannels'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import {
  MINI_ARTWORK_SIZE,
  MINI_CONTENT_SIDE_INSET,
  MINI_EXPANDED_TRANSPORT_RIGHT_INSET,
  MINI_WIDE_ARTWORK_SIZE,
  MINI_WIDE_CONTROL_GAP,
} from './miniStyles'
import {
  MINI_WIDE_ACTION_BOX_SIZE,
  MINI_WIDE_TRACK_INFO_INSET,
  MINI_WIDE_TRANSPORT_WIDTH,
} from './miniWideStyles'

const MINI_FONT = FONT_SIZES.lg
const FULL_FONT = FONT_SIZES.xxl
const MINI_PLAY_BOX_SIZE = MINI_ARTWORK_SIZE
const FAVORITE_CLUSTER_WIDTH = 2 * MIN_TOUCH_TARGET - 2 * 3
const WIDE_TRANSPORT_CLUSTER_WIDTH =
  2 * MINI_WIDE_ACTION_BOX_SIZE + MINI_WIDE_TRANSPORT_WIDTH + 2 * MINI_WIDE_CONTROL_GAP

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
  wideBottomInsetShared: makeMutable(20),
  ...overrides,
})

const compactPill = (barProgress = 0) =>
  getMiniPlayerGeometry({
    barProgress,
    contentWidth: 400,
    fullScreenHeight: 800,
    isWideLayout: false,
    screenWidth: 400,
    tabBarHeight: 98,
    wideBottomInset: 20,
  })

const wideGeometry = () =>
  makeGeometry({
    contentWidthShared: makeMutable(1024),
    fullScreenHeightShared: makeMutable(768),
    screenWidthShared: makeMutable(1024),
  })

const widePill = () =>
  getMiniPlayerGeometry({
    barProgress: 0,
    contentWidth: 1024,
    fullScreenHeight: 768,
    isWideLayout: true,
    screenWidth: 1024,
    tabBarHeight: 98,
    wideBottomInset: 20,
  })

describe('getExpandTitleFlightFromChannels — rest parity with the retired mini text', () => {
  test('compact touch rest lands on the mini title/subtitle slot', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const pill = compactPill()
    const textWidth =
      pill.width -
      MINI_CONTENT_SIDE_INSET -
      MINI_EXPANDED_TRANSPORT_RIGHT_INSET -
      MINI_PLAY_BOX_SIZE -
      MINI_ARTWORK_SIZE -
      INDENTS.low * 2
    const blockHeight = getTrackTextHeight(MINI_FONT, 1)

    expect(flight.miniRect).toEqual({
      height: blockHeight,
      left: pill.left + MINI_CONTENT_SIDE_INSET + MINI_ARTWORK_SIZE + INDENTS.low,
      top: pill.top + (pill.height - blockHeight) / 2,
      width: textWidth,
    })
  })

  test('compact collapsed bar tracks the narrower pill and collapsed padding', () => {
    const geometry = makeGeometry({ barProgress: makeMutable(1) })
    const flight = getExpandTitleFlightFromChannels(geometry)
    const pill = compactPill(1)
    const textWidth =
      pill.width -
      MINI_CONTENT_SIDE_INSET * 2 -
      MINI_PLAY_BOX_SIZE -
      MINI_ARTWORK_SIZE -
      INDENTS.low * 2

    expect(flight.miniRect.width).toBe(textWidth)
    expect(flight.miniRect.left).toBe(
      pill.left + MINI_CONTENT_SIDE_INSET + MINI_ARTWORK_SIZE + INDENTS.low,
    )
  })

  test('wide touch rest lands on the mini wide title/subtitle slot', () => {
    const geometry = wideGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const pill = widePill()
    const rightCluster = MINI_WIDE_ARTWORK_SIZE * 3 + MINI_WIDE_CONTROL_GAP * 2
    const trackInfoWidth =
      pill.width -
      MINI_CONTENT_SIDE_INSET -
      MINI_EXPANDED_TRANSPORT_RIGHT_INSET -
      WIDE_TRANSPORT_CLUSTER_WIDTH -
      rightCluster -
      MINI_WIDE_CONTROL_GAP * 2 -
      MINI_WIDE_TRACK_INFO_INSET

    expect(flight.miniRect).toEqual({
      height: getTrackTextHeight(MINI_FONT, 1),
      left:
        pill.left +
        MINI_CONTENT_SIDE_INSET +
        WIDE_TRANSPORT_CLUSTER_WIDTH +
        MINI_WIDE_CONTROL_GAP +
        MINI_WIDE_TRACK_INFO_INSET +
        MINI_WIDE_ARTWORK_SIZE +
        INDENTS.low,
      top: pill.top + (pill.height - getTrackTextHeight(MINI_FONT, 1)) / 2,
      width: trackInfoWidth - MINI_WIDE_ARTWORK_SIZE - INDENTS.low * 2,
    })
  })

  test('wide non-touch account for the extra expand button in the right cluster', () => {
    const geometry = wideGeometry()
    geometry.nonTouch = true
    const flight = getExpandTitleFlightFromChannels(geometry)
    const touchFlight = getExpandTitleFlightFromChannels(wideGeometry())

    expect(flight.miniRect.width).toBe(
      touchFlight.miniRect.width - MINI_WIDE_ARTWORK_SIZE - MINI_WIDE_CONTROL_GAP,
    )
  })
})

describe('getExpandTitleFlightFromChannels — end pose is the TrackInfoRow slot', () => {
  test('fullscreen rect matches the TrackInfoRow text container geometry', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const gutter = INDENTS.highest
    const parentWidth = 400 - gutter * 2
    const rowWidth =
      APP_MAX_CONTENT_WIDTH == null ? parentWidth : Math.min(parentWidth, APP_MAX_CONTENT_WIDTH)
    const middleArea = getFullscreenMiddleArea({ height: 800, width: 400 }, 20, 1)
    const blockHeight = getTrackTextHeight(FULL_FONT, 1)
    const rowHeight = Math.max(blockHeight, MIN_TOUCH_TARGET)

    expect(flight.fullRect).toEqual({
      height: blockHeight,
      left: gutter,
      top: middleArea.height + (rowHeight - blockHeight) / 2,
      width: rowWidth - FAVORITE_CLUSTER_WIDTH,
    })
  })

  test('follows responsive insets and fontScale in the fullscreen slot', () => {
    const geometry = makeGeometry({
      fontScaleShared: makeMutable(1.2),
      leftInsetShared: makeMutable(12),
      rightInsetShared: makeMutable(20),
    })
    const flight = getExpandTitleFlightFromChannels(geometry)
    const gutterLeft = INDENTS.highest + 12
    const gutterRight = INDENTS.highest + 20
    const parentWidth = 400 - gutterLeft - gutterRight

    expect(flight.fullRect.left).toBe(gutterLeft)
    expect(flight.fullRect.width).toBe(parentWidth - FAVORITE_CLUSTER_WIDTH)
    expect(flight.fullRect.height).toBe(getTrackTextHeight(FULL_FONT, 1.2))
  })
})

describe('getExpandTitlePose', () => {
  const geometry = makeGeometry()
  const flight = getExpandTitleFlightFromChannels(geometry)

  test('rests exactly on the mini slot at p = 0', () => {
    const pose = getExpandTitlePose(0, flight)

    expect(pose.clipScaleX).toBeCloseTo(flight.miniRect.width / flight.fullRect.width, 10)
    expect(pose.clipScaleY).toBeCloseTo(flight.miniRect.height / flight.fullRect.height, 10)
    const pill = compactPill()

    expect(pose.translateX).toBe(flight.miniRect.left - pill.left - flight.fullRect.left)
    expect(pose.translateY).toBe(flight.miniRect.top - pill.top - flight.fullRect.top)
  })

  test('lands on the exact fullscreen slot with identity transforms at p = 1', () => {
    expect(getExpandTitlePose(1, flight)).toEqual({
      clipScaleX: 1,
      clipScaleY: 1,
      contentScaleX: 1,
      contentScaleY: 1,
      translateX: 0,
      translateY: 0,
    })
  })

  test('starts moving fast and decelerates smoothly only in the last 30% of the flight', () => {
    const titleCenter = {
      x: flight.miniRect.left + flight.miniRect.width / 2,
      y: flight.miniRect.top + flight.miniRect.height / 2,
    }
    const fullCenter = {
      x: flight.fullRect.left + flight.fullRect.width / 2,
      y: flight.fullRect.top + flight.fullRect.height / 2,
    }
    const screenCenter = (p: number) => {
      const pose = getExpandTitlePose(p, flight)
      const left = flight.containerLeft * (1 - p) + flight.fullRect.left + pose.translateX
      const top = flight.containerTop * (1 - p) + flight.fullRect.top + pose.translateY

      return {
        x: left + (flight.fullRect.width * pose.clipScaleX) / 2,
        y: top + (flight.fullRect.height * pose.clipScaleY) / 2,
      }
    }
    const progressAt = (p: number) => {
      if (p <= 0.7) return p * 1.25

      const u = (p - 0.7) / 0.3
      const inverse = 1 - u

      return 1 - (inverse * inverse * inverse) / 8
    }
    const expectedAt = (p: number) => {
      const t = progressAt(p)

      return {
        x: titleCenter.x + (fullCenter.x - titleCenter.x) * t,
        y: titleCenter.y + (fullCenter.y - titleCenter.y) * t,
      }
    }
    const fraction = (p: number) =>
      Math.abs(screenCenter(p).y - titleCenter.y) / Math.abs(fullCenter.y - titleCenter.y)

    expect(screenCenter(0)).toEqual(titleCenter)
    expect(screenCenter(0.1).y).toBeLessThan(titleCenter.y)
    expect(fraction(0.1)).toBeCloseTo(0.125, 10)
    expect(fraction(0.2) - fraction(0.1)).toBeCloseTo(0.125, 10)
    expect(fraction(0.6) - fraction(0.5)).toBeCloseTo(0.125, 10)
    expect(fraction(0.8) - fraction(0.7)).toBeLessThan(0.125)
    expect(fraction(1) - fraction(0.9)).toBeLessThan(fraction(0.8) - fraction(0.7))
    const beforeDecel = (getExpandTitleEase(0.7) - getExpandTitleEase(0.699)) / 0.001
    const afterDecel = (getExpandTitleEase(0.701) - getExpandTitleEase(0.7)) / 0.001
    const finalVelocity = (getExpandTitleEase(1) - getExpandTitleEase(0.999)) / 0.001
    expect(beforeDecel).toBeCloseTo(afterDecel, 1)
    expect(finalVelocity).toBeLessThan(0.01)
    expect(getExpandTitleEase(0)).toBe(0)
    expect(getExpandTitleEase(1)).toBe(1)
    for (const p of [0.1, 0.25, 0.5, 0.7, 0.8, 0.9]) {
      expect(screenCenter(p).y).toBeCloseTo(expectedAt(p).y, 10)
      expect(screenCenter(p).x).toBeCloseTo(expectedAt(p).x, 10)
    }
    expect(getExpandTitlePose(1, flight)).toEqual(getExpandTitlePose(1.2, flight))
    expect(screenCenter(1)).toEqual(fullCenter)
  })

  test('moves the title slower than the cover because its displacement is smaller', () => {
    const coverFlight = getExpandArtworkFlightFromChannels(geometry)
    const titleCenter = (rect: { height: number; left: number; top: number; width: number }) => ({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    })
    const titleRest = titleCenter(flight.miniRect)
    const titleEnd = titleCenter(flight.fullRect)
    const titleDistance = Math.hypot(titleEnd.x - titleRest.x, titleEnd.y - titleRest.y)
    const coverRest = {
      x: coverFlight.miniCenterX,
      y: coverFlight.sheetTop + coverFlight.pillHeight / 2,
    }
    const coverDistance = Math.hypot(
      coverFlight.endCenterX - coverRest.x,
      coverFlight.endCenterY - coverRest.y,
    )

    // Both layers run over the full [0, 1] flight; the smaller title distance
    // makes its average speed lower than the cover's.
    expect(titleDistance).toBeLessThan(coverDistance)
  })

  test('snaps to the final pose instantly under reduced motion', () => {
    expect(getExpandTitlePose(0, flight, true)).toEqual(getExpandTitlePose(0, flight))
    expect(getExpandTitlePose(0.01, flight, true)).toEqual({
      clipScaleX: 1,
      clipScaleY: 1,
      contentScaleX: 1,
      contentScaleY: 1,
      translateX: 0,
      translateY: 0,
    })
  })
})

describe('getTitleMarqueeViewportWidth', () => {
  const geometry = makeGeometry()
  const flight = getExpandTitleFlightFromChannels(geometry)

  test('matches mini text overflow at rest and fullscreen TrackInfoRow at the end', () => {
    expect(getTitleMarqueeViewportWidth(0, flight)).toBe(
      flight.miniRect.width / (MINI_FONT / FULL_FONT),
    )
    expect(getTitleMarqueeViewportWidth(0.5, flight)).toBe(
      flight.miniRect.width / (MINI_FONT / FULL_FONT),
    )
    expect(getTitleMarqueeViewportWidth(1, flight)).toBe(flight.fullRect.width)
  })
})

describe('title aspect mismatch', () => {
  test('maps the clip rect to the mini slot and compensates the text content scale', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const rest = getExpandTitlePose(0, flight)
    const glyphScale = MINI_FONT / FULL_FONT

    expect(flight.fullRect.width * rest.clipScaleX).toBeCloseTo(flight.miniRect.width, 10)
    expect(flight.fullRect.height * rest.clipScaleY).toBeCloseTo(flight.miniRect.height, 10)
    expect(rest.clipScaleX * rest.contentScaleX).toBeCloseTo(glyphScale, 10)
    expect(rest.clipScaleY * rest.contentScaleY).toBeCloseTo(glyphScale, 10)
    expect(flight.miniRect.width / flight.fullRect.width).not.toBeCloseTo(
      flight.miniRect.height / flight.fullRect.height,
      2,
    )
  })
})

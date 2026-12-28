import { makeMutable } from 'react-native-reanimated'
import { APP_MAX_CONTENT_WIDTH } from 'shared/ui/layout'
import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { getMiniPlayerGeometry } from '../../lib/getMiniPlayerGeometry'
import { blendPillGroupValue, getPillGroupReveal } from '../../lib/pillGroupPose'
import { getTrackTextHeight } from '../../lib/trackTextMetrics'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { getExpandTitleEase, getExpandTitleScaleEase, TITLE_SCALE_START } from './expandTitleEase'
import { getLocalExpandTitlePose } from './expandTitleLocalPose'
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
  topInsetShared: makeMutable(0),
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
      MINI_ARTWORK_SIZE -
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
      MINI_ARTWORK_SIZE -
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

  test('keeps the block center on the fast-start decelerating profile over [0, 1]', () => {
    const titleCenter = {
      x: flight.miniRect.left + flight.miniRect.width / 2,
      y: flight.miniRect.top + flight.miniRect.height / 2,
    }
    const fullCenter = {
      x: flight.fullRect.left + flight.fullRect.width / 2,
      y: flight.fullRect.top + flight.fullRect.height / 2,
    }
    const centerAt = (p: number) => {
      const pose = getExpandTitlePose(p, flight)
      const left = flight.containerLeft * (1 - p) + flight.fullRect.left + pose.translateX

      return {
        x: left + (flight.fullRect.width * pose.clipScaleX) / 2,
        y:
          flight.containerTop * (1 - p) +
          flight.fullRect.top +
          pose.translateY +
          (flight.fullRect.height * pose.clipScaleY) / 2,
      }
    }
    const expectedAt = (p: number) => {
      const t = getExpandTitleEase(p)

      return {
        x: titleCenter.x + (fullCenter.x - titleCenter.x) * t,
        y: titleCenter.y + (fullCenter.y - titleCenter.y) * t,
      }
    }
    const fraction = (p: number) =>
      Math.abs(centerAt(p).y - titleCenter.y) / Math.abs(fullCenter.y - titleCenter.y)

    expect(centerAt(0)).toEqual(titleCenter)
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
    for (const p of [0.1, 0.25, 0.5, 0.7, 0.8, 0.9, 0.95, 0.999]) {
      expect(centerAt(p).x).toBeCloseTo(expectedAt(p).x, 10)
      expect(centerAt(p).y).toBeCloseTo(expectedAt(p).y, 10)
    }
    expect(getExpandTitlePose(1, flight)).toEqual(getExpandTitlePose(1.2, flight))
    expect(centerAt(1)).toEqual(fullCenter)
  })

  test('keeps the rest scale until ~0.9, then grows to 1 in the last 10% without a kink', () => {
    const restClipX = flight.miniRect.width / flight.fullRect.width
    const restClipY = flight.miniRect.height / flight.fullRect.height
    const restGlyph = MINI_FONT / FULL_FONT
    const scaleAt = (p: number) => {
      const pose = getExpandTitlePose(p, flight)

      return {
        clipX: pose.clipScaleX,
        clipY: pose.clipScaleY,
        contentX: pose.contentScaleX,
        contentY: pose.contentScaleY,
      }
    }
    const scaledAt = (p: number) => {
      const s = getExpandTitleScaleEase(p)

      return {
        clipX: restClipX + (1 - restClipX) * s,
        clipY: restClipY + (1 - restClipY) * s,
        contentX: (restGlyph + (1 - restGlyph) * s) / (restClipX + (1 - restClipX) * s),
        contentY: (restGlyph + (1 - restGlyph) * s) / (restClipY + (1 - restClipY) * s),
      }
    }

    expect(TITLE_SCALE_START).toBeCloseTo(0.9, 10)
    expect(getExpandTitleScaleEase(0)).toBe(0)
    expect(getExpandTitleScaleEase(TITLE_SCALE_START)).toBe(0)
    expect(getExpandTitleScaleEase(1)).toBe(1)
    for (const p of [0, 0.1, 0.5, 0.7, 0.89, TITLE_SCALE_START])
      expect(scaleAt(p)).toEqual({
        clipX: restClipX,
        clipY: restClipY,
        contentX: restGlyph / restClipX,
        contentY: restGlyph / restClipY,
      })
    // Mid-window the quadratic ease-in has covered a quarter of the growth.
    expect(getExpandTitleScaleEase(0.95)).toBeCloseTo(0.25, 10)
    expect(scaleAt(0.95)).toEqual(scaledAt(0.95))
    // Continuous velocity at the window start: the flat rest (zero speed) meets
    // the zero-derivative ease-in with no kink.
    const startRate = (scaleAt(TITLE_SCALE_START + 1e-5).clipX - restClipX) / 1e-5
    const flatRate = (scaleAt(TITLE_SCALE_START - 1e-5).clipX - restClipX) / 1e-5
    expect(Math.abs(startRate)).toBeLessThan(1e-3)
    expect(flatRate).toBe(0)
    // Monotonic growth through the window, landing on identity at p = 1.
    let previous = -1
    for (const p of [0.9, 0.92, 0.95, 0.98, 0.999, 1]) {
      const { clipX, clipY } = scaleAt(p)
      expect(clipX).toBeGreaterThan(previous)
      expect(clipX).toBeGreaterThanOrEqual(restClipX)
      expect(clipX).toBeLessThanOrEqual(1)
      expect(clipY).toBeGreaterThanOrEqual(restClipY)
      expect(clipY).toBeLessThanOrEqual(1)
      expect(clipX).toBeCloseTo(scaledAt(p).clipX, 10)
      expect(clipY).toBeCloseTo(scaledAt(p).clipY, 10)
      expect(scaleAt(p).contentX * clipX).toBeCloseTo(
        restGlyph + (1 - restGlyph) * getExpandTitleScaleEase(p),
        10,
      )
      previous = clipX
    }
    expect(scaleAt(1)).toEqual({ clipX: 1, clipY: 1, contentX: 1, contentY: 1 })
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

describe('getLocalExpandTitlePose — per-axis container-local conversion', () => {
  const geometry = makeGeometry()
  const flight = getExpandTitleFlightFromChannels(geometry)
  const channels = geometry

  const expectedScreenTitle = (p: number) => {
    const rest = getExpandTitlePose(0, flight)
    const solo = getExpandTitlePose(p, flight)
    const reveal = getPillGroupReveal(p)
    const [{ translateX }, { translateY }] = getContainerTransformStyle(p, channels)
    const restGlyphX = rest.clipScaleX * rest.contentScaleX
    const restGlyphY = rest.clipScaleY * rest.contentScaleY
    const soloGlyphX = solo.clipScaleX * solo.contentScaleX
    const soloGlyphY = solo.clipScaleY * solo.contentScaleY
    const clipScaleX = blendPillGroupValue(rest.clipScaleX, solo.clipScaleX, reveal)
    const clipScaleY = blendPillGroupValue(rest.clipScaleY, solo.clipScaleY, reveal)
    const glyphX = blendPillGroupValue(restGlyphX, soloGlyphX, reveal)
    const glyphY = blendPillGroupValue(restGlyphY, soloGlyphY, reveal)

    return {
      clipScaleX,
      clipScaleY,
      contentScaleX: glyphX / clipScaleX,
      contentScaleY: glyphY / clipScaleY,
      left: blendPillGroupValue(
        flight.containerLeft + flight.fullRect.left + rest.translateX,
        translateX + flight.fullRect.left + solo.translateX,
        reveal,
      ),
      top: blendPillGroupValue(
        flight.containerTop + flight.fullRect.top + rest.translateY,
        translateY + flight.fullRect.top + solo.translateY,
        reveal,
      ),
    }
  }

  test('divides clip scales per axis and keeps the content compensation', () => {
    for (const p of [0, 0.1, 0.5, 0.9, 0.95, 1]) {
      const pose = expectedScreenTitle(p)
      const local = getLocalExpandTitlePose(p, flight, channels)
      const [, , { scaleX }, { scaleY }] = getContainerTransformStyle(p, channels)

      expect(local.clipScaleX * scaleX).toBeCloseTo(pose.clipScaleX, 9)
      expect(local.clipScaleY * scaleY).toBeCloseTo(pose.clipScaleY, 9)
      expect(local.contentScaleX).toBeCloseTo(pose.contentScaleX, 9)
      expect(local.contentScaleY).toBeCloseTo(pose.contentScaleY, 9)
    }
  })

  test('composes to the pill group screen block rect and glyph scale at sampled progress', () => {
    for (const p of [0, 0.05, 0.25, 0.5, 0.75, 0.9, 0.95, 1]) {
      const pose = expectedScreenTitle(p)
      const local = getLocalExpandTitlePose(p, flight, channels)
      const [{ translateX: cTx }, { translateY: cTy }, { scaleX }, { scaleY }] =
        getContainerTransformStyle(p, channels)

      expect(cTx + scaleX * (flight.fullRect.left + local.translateX)).toBeCloseTo(pose.left, 9)
      expect(cTy + scaleY * (flight.fullRect.top + local.translateY)).toBeCloseTo(pose.top, 9)
      expect(scaleX * local.clipScaleX).toBeCloseTo(pose.clipScaleX, 9)
      expect(scaleY * local.clipScaleY).toBeCloseTo(pose.clipScaleY, 9)
      expect(scaleX * local.clipScaleX * local.contentScaleX).toBeCloseTo(
        pose.clipScaleX * pose.contentScaleX,
        9,
      )
      expect(scaleY * local.clipScaleY * local.contentScaleY).toBeCloseTo(
        pose.clipScaleY * pose.contentScaleY,
        9,
      )
    }
  })

  test('composes the reduced-motion final pose to the legacy pose', () => {
    const p = 0.5
    const pose = getExpandTitlePose(p, flight, true)
    const local = getLocalExpandTitlePose(p, flight, channels, true)
    const [{ translateX: cTx }, { translateY: cTy }, { scaleX }, { scaleY }] =
      getContainerTransformStyle(p, channels)
    const legacyContainerLeft = flight.containerLeft * (1 - p)
    const legacyContainerTop = flight.containerTop * (1 - p)

    expect(cTx + scaleX * (flight.fullRect.left + local.translateX)).toBeCloseTo(
      legacyContainerLeft + flight.fullRect.left + pose.translateX,
      9,
    )
    expect(cTy + scaleY * (flight.fullRect.top + local.translateY)).toBeCloseTo(
      legacyContainerTop + flight.fullRect.top + pose.translateY,
      9,
    )
  })
})

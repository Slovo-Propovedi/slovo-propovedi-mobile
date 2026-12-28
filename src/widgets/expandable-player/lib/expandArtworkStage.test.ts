import { RADIUSES } from 'shared/ui/theme'
import {
  getMiniArtworkCenterXOffset,
  getMiniArtworkSize,
} from '../ui/ExpandablePlayer/miniArtworkSlot'
import { type ExpandArtworkFlight, getExpandArtworkFlight } from './expandArtworkFlight'
import { getExpandArtworkLocalPose } from './expandArtworkLocalPose'
import { getArtworkMidProgress, getExpandArtworkPose } from './expandArtworkStage'
import { getContainerGeometryStyle } from './getContainerGeometryStyle'
import { getContainerTransformStyle } from './getContainerTransformStyle'
import { blendPillGroupValue, getPillGroupReveal } from './pillGroupPose'

const WINDOW = { height: 800, width: 400 }
const TAB_BAR_HEIGHT = 98
const WIDE_BOTTOM_INSET = 20
// Compact pill for 400x800: expanded bar geometry (tab bar 98, 48dp pill).
const MINI_PILL = { height: 48, left: 25, top: 654 }
const FULL_SIZE = 248
const MIDDLE_AREA_HEIGHT = 514
const MINI_SCALE = 36 / FULL_SIZE
const END_CENTER_X = 200
const END_CENTER_Y = 257

const flightInput = {
  barProgress: 0,
  contentWidth: WINDOW.width,
  fullScreenHeight: WINDOW.height,
  fullSize: FULL_SIZE,
  isWideLayout: false,
  middleAreaHeight: MIDDLE_AREA_HEIGHT,
  miniCenterXOffset: getMiniArtworkCenterXOffset(false),
  miniSize: getMiniArtworkSize(false),
  screenWidth: WINDOW.width,
  tabBarHeight: TAB_BAR_HEIGHT,
  wideBottomInset: WIDE_BOTTOM_INSET,
}

const flight = (): ExpandArtworkFlight => getExpandArtworkFlight(flightInput)

const MID = (MINI_PILL.top + MINI_PILL.height / 2 - WINDOW.height / 2) / MINI_PILL.top
const REST_RADIUS = RADIUSES.low / MINI_SCALE

describe('getExpandArtworkFlight', () => {
  test('derives the mini slot from the same pill geometry the sheet grows from', () => {
    const derived = flight()

    expect(derived.sheetLeft).toBe(MINI_PILL.left)
    expect(derived.sheetTop).toBe(MINI_PILL.top)
    expect(derived.pillHeight).toBe(MINI_PILL.height)
    expect(derived.miniCenterX).toBe(MINI_PILL.left + 34)
    expect(derived.miniSize).toBe(36)
    expect(derived.endCenterX).toBe(END_CENTER_X)
    expect(derived.endCenterY).toBe(END_CENTER_Y)
  })

  test('follows the collapsed bar pill geometry', () => {
    const derived = getExpandArtworkFlight({ ...flightInput, barProgress: 1 })
    // Collapsed row: left = side inset 36 + circle 48 + gap 8; top = 800 - 30 - 48.
    expect(derived.sheetLeft).toBe(92)
    expect(derived.sheetTop).toBe(722)
  })
})

describe('getArtworkMidProgress', () => {
  test('solves the progress where the rising cover centre reaches the screen middle', () => {
    const derived = flight()

    expect(getArtworkMidProgress(derived)).toBeCloseTo(MID, 10)
    // The cover rides pillHeight / 2 below the sheet top, which moves up by
    // sheetTop per unit progress: at MID its centre is the window middle.
    const coverCenterY = derived.sheetTop * (1 - MID) + derived.pillHeight / 2

    expect(coverCenterY).toBeCloseTo(WINDOW.height / 2, 10)
  })

  test('derives the boundary from the window height, not a fixed constant', () => {
    const shortWindow = { ...flight(), windowHeight: 600 }
    const tallWindow = { ...flight(), windowHeight: 900 }

    expect(getArtworkMidProgress(shortWindow)).toBeGreaterThan(MID)
    expect(getArtworkMidProgress(tallWindow)).toBeLessThan(MID)
  })

  test('starts in phase two when the pill already rests at or above the middle', () => {
    expect(getArtworkMidProgress({ ...flight(), sheetTop: 0 })).toBe(0)
    expect(
      getArtworkMidProgress({ ...flight(), pillHeight: 48, sheetTop: 40, windowHeight: 800 }),
    ).toBe(0)
  })
})

describe('getExpandArtworkPose — phase 1 (ride the growing sheet, still small)', () => {
  test('starts exactly on the mini slot relative to the sheet', () => {
    expect(getExpandArtworkPose(0, flight())).toEqual({
      opacity: 1,
      radius: REST_RADIUS,
      scale: MINI_SCALE,
      translateX: 34 - END_CENTER_X,
      translateY: MINI_PILL.height / 2 - END_CENTER_Y,
    })
  })

  test('keeps the mini size and lifts with the sheet top, pinned at the original screen X', () => {
    const derived = flight()
    const p = MID / 2
    const pose = getExpandArtworkPose(p, derived)

    expect(pose.scale).toBeCloseTo(MINI_SCALE, 10)
    // Sheet-relative Y stays at the pill's half height: the cover moves up with
    // the growing substrate.
    expect(pose.translateY).toBeCloseTo(MINI_PILL.height / 2 - END_CENTER_Y, 10)
    // Screen X stays on the original mini slot centre.
    const screenX = pose.translateX + END_CENTER_X + derived.sheetLeft * (1 - p)

    expect(screenX).toBeCloseTo(MINI_PILL.left + 34, 10)
    // And its screen centre has risen with the sheet.
    const screenY = pose.translateY + END_CENTER_Y + derived.sheetTop * (1 - p)

    expect(screenY).toBeCloseTo(derived.sheetTop * (1 - p) + derived.pillHeight / 2, 10)
  })
})

describe('getExpandArtworkPose — phase 2 (arc and ease-in scale)', () => {
  test('is continuous at the mid-screen boundary', () => {
    const derived = flight()
    const before = getExpandArtworkPose(MID - 1e-9, derived)
    const after = getExpandArtworkPose(MID + 1e-9, derived)

    expect(after.translateX).toBeCloseTo(before.translateX, 5)
    expect(after.translateY).toBeCloseTo(before.translateY, 5)
    expect(after.scale).toBeCloseTo(before.scale, 5)
    expect(after.radius).toBeCloseTo(before.radius, 5)
  })

  test('keeps the visual radius at the 8dp mini cover at rest', () => {
    const rest = getExpandArtworkPose(0, flight())

    expect(rest.radius * rest.scale).toBeCloseTo(RADIUSES.low, 10)
    const midPhaseOne = getExpandArtworkPose(MID / 2, flight())

    expect(midPhaseOne.radius * midPhaseOne.scale).toBeCloseTo(RADIUSES.low, 10)
  })

  test('lands the cover on the slider radius at fullscreen', () => {
    const full = getExpandArtworkPose(1, flight())

    expect(full.radius).toBe(RADIUSES.slider)
    expect(full.radius * full.scale).toBe(RADIUSES.slider)
  })

  test('moves along the quadratic arc below the straight chord at half progress', () => {
    const derived = flight()
    // u = 0.5 sits at (1 + MID) / 2.
    const p = (1 + MID) / 2
    const pose = getExpandArtworkPose(p, derived)
    const screenX = pose.translateX + END_CENTER_X + derived.sheetLeft * (1 - p)
    const screenY = pose.translateY + END_CENTER_Y + derived.sheetTop * (1 - p)

    // Quadratic Bezier: start (59, 400), control (200, 400), end (200, 257).
    expect(screenX).toBeCloseTo(164.75, 6)
    expect(screenY).toBeCloseTo(364.25, 6)
    // Not a straight line: the chord midpoint would be (129.5, 328.5).
    expect(screenX).not.toBeCloseTo(129.5, 1)
    expect(screenY).not.toBeCloseTo(328.5, 1)
  })

  test('scales with an ease-in: slow start, accelerating to fast', () => {
    const derived = flight()
    const scaleAtU = (u: number) => getExpandArtworkPose(MID + (1 - MID) * u, derived).scale
    const firstHalf = scaleAtU(0.5) - scaleAtU(0)
    const secondHalf = scaleAtU(1) - scaleAtU(0.5)

    expect(scaleAtU(0)).toBeCloseTo(MINI_SCALE, 10)
    expect(scaleAtU(0.5)).toBeCloseTo(MINI_SCALE + (1 - MINI_SCALE) * 0.25, 10)
    expect(scaleAtU(0.25)).toBeCloseTo(MINI_SCALE + (1 - MINI_SCALE) * 0.0625, 10)
    expect(secondHalf).toBeGreaterThan(firstHalf)
  })

  test('ends exactly on the settled cover slot with an identity transform', () => {
    expect(getExpandArtworkPose(1, flight())).toEqual({
      opacity: 1,
      radius: RADIUSES.slider,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
    expect(getExpandArtworkPose(1.4, flight())).toEqual({
      opacity: 1,
      radius: RADIUSES.slider,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
  })

  test('mirrors the same path on collapse', () => {
    const derived = flight()
    const opening = getExpandArtworkPose(0.72, derived)
    const closing = getExpandArtworkPose(0.72, derived)

    expect(closing).toEqual(opening)
  })
})

describe('getExpandArtworkPose — reduced motion', () => {
  test('keeps the mini rest pose at collapsed rest and snaps to the final pose once expanding', () => {
    const rest = getExpandArtworkPose(0, flight(), true)

    expect(rest).toEqual({
      opacity: 1,
      radius: REST_RADIUS,
      scale: MINI_SCALE,
      translateX: 34 - END_CENTER_X,
      translateY: MINI_PILL.height / 2 - END_CENTER_Y,
    })
    expect(getExpandArtworkPose(0.2, flight(), true)).toEqual({
      opacity: 1,
      radius: RADIUSES.slider,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
    expect(getExpandArtworkPose(1, flight(), true)).toEqual({
      opacity: 1,
      radius: RADIUSES.slider,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
  })
})

const channels = {
  barProgress: { value: flightInput.barProgress },
  contentWidthShared: { value: flightInput.contentWidth },
  forceWide: false,
  fullScreenHeightShared: { value: flightInput.fullScreenHeight },
  screenWidthShared: { value: flightInput.screenWidth },
  tabBarHeightShared: { value: flightInput.tabBarHeight },
  topInsetShared: { value: 0 },
  wideBottomInsetShared: { value: flightInput.wideBottomInset },
}

describe('getExpandArtworkLocalPose — per-axis container-local conversion', () => {
  const derived = flight()

  const expectedScreenPose = (p: number) => {
    const rest = getExpandArtworkPose(0, derived)
    const solo = getExpandArtworkPose(p, derived)
    const reveal = getPillGroupReveal(p)
    const [{ translateX }, { translateY }] = getContainerTransformStyle(p, channels)

    return {
      centerX: blendPillGroupValue(
        derived.sheetLeft + derived.endCenterX + rest.translateX,
        translateX + derived.endCenterX + solo.translateX,
        reveal,
      ),
      centerY: blendPillGroupValue(
        derived.sheetTop + derived.endCenterY + rest.translateY,
        translateY + derived.endCenterY + solo.translateY,
        reveal,
      ),
      radius: blendPillGroupValue(rest.radius, solo.radius, reveal),
      scale: blendPillGroupValue(rest.scale, solo.scale, reveal),
    }
  }

  test('divides the visual scale by each container axis scale', () => {
    for (const p of [0, MID / 2, MID, (1 + MID) / 2, 1]) {
      const pose = expectedScreenPose(p)
      const local = getExpandArtworkLocalPose(p, derived, channels)
      const [, , { scaleX }, { scaleY }] = getContainerTransformStyle(p, channels)

      expect(local.scaleX * scaleX).toBeCloseTo(pose.scale, 9)
      expect(local.scaleY * scaleY).toBeCloseTo(pose.scale, 9)
    }
  })

  test('composes to the pill group screen centre at every sampled progress', () => {
    for (const p of [0, MID / 2, MID, (1 + MID) / 2, 0.9, 1]) {
      const pose = expectedScreenPose(p)
      const local = getExpandArtworkLocalPose(p, derived, channels)
      const [{ translateX: cTx }, { translateY: cTy }, { scaleX }, { scaleY }] =
        getContainerTransformStyle(p, channels)

      expect(cTx + scaleX * (derived.endCenterX + local.translateX)).toBeCloseTo(pose.centerX, 9)
      expect(cTy + scaleY * (derived.endCenterY + local.translateY)).toBeCloseTo(pose.centerY, 9)
    }
  })

  test('divides the screen-space tuck offset by the Y axis scale', () => {
    const p = 0
    const tuckY = 96
    const withoutTuck = getExpandArtworkLocalPose(p, derived, channels)
    const withTuck = getExpandArtworkLocalPose(p, derived, channels, false, tuckY)
    const [, { translateY: cTy }, , { scaleY }] = getContainerTransformStyle(p, channels)

    expect(cTy + scaleY * (derived.endCenterY + withTuck.translateY)).toBeCloseTo(
      cTy + scaleY * (derived.endCenterY + withoutTuck.translateY) + tuckY,
      9,
    )
  })

  test('keeps the scalar local radius (it projects circular under uniform visual scale)', () => {
    const p = (1 + MID) / 2
    const local = getExpandArtworkLocalPose(p, derived, channels)
    const pose = expectedScreenPose(p)
    const [{ scaleX }, { scaleY }] = [
      getContainerTransformStyle(p, channels)[2],
      getContainerTransformStyle(p, channels)[3],
    ]

    expect(local.radius).toBe(pose.radius)
    expect(local.scaleX * scaleX).toBeCloseTo(local.scaleY * scaleY, 9)
    expect(local.radius * local.scaleX * scaleX).toBeCloseTo(pose.radius * pose.scale, 9)
  })

  test('composes the reduced-motion final pose to the legacy centre', () => {
    const p = 0.5
    const pose = getExpandArtworkPose(p, derived, true)
    const legacy = getContainerGeometryStyle({ ...flightInput, progress: p })
    const local = getExpandArtworkLocalPose(p, derived, channels, true)
    const [{ translateX: cTx }, { translateY: cTy }, { scaleX }, { scaleY }] =
      getContainerTransformStyle(p, channels)

    expect(cTx + scaleX * (derived.endCenterX + local.translateX)).toBeCloseTo(
      legacy.left + derived.endCenterX + pose.translateX,
      9,
    )
    expect(cTy + scaleY * (derived.endCenterY + local.translateY)).toBeCloseTo(
      legacy.top + derived.endCenterY + pose.translateY,
      9,
    )
  })
})

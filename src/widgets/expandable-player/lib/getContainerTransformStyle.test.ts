import { BAR_BOTTOM_INSET_MIN } from 'shared/ui/layout'
import { getContainerGeometryStyle } from './getContainerGeometryStyle'
import { getContainerTransformStyle } from './getContainerTransformStyle'
import { getFlightSheetRect } from './getFlightSheetRect'

interface LayoutCase {
  barProgress: number
  contentWidth: number
  forceWide?: boolean
  fullScreenHeight: number
  isWideLayout?: boolean
  label: string
  screenWidth: number
  tabBarHeight: number
  wideBottomInset: number
}

const PROGRESS_STEPS = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]
const BAR_HEIGHT = 98
const WIDE_INSET = 20

const layoutCase = (
  label: string,
  screenWidth: number,
  fullScreenHeight: number,
  overrides: Partial<LayoutCase> = {},
): LayoutCase => ({
  barProgress: 0,
  contentWidth: Math.min(screenWidth, fullScreenHeight),
  fullScreenHeight,
  label,
  screenWidth,
  tabBarHeight: BAR_HEIGHT,
  wideBottomInset: WIDE_INSET,
  ...overrides,
})

const LAYOUTS: LayoutCase[] = [
  layoutCase('compact expanded 400x800', 400, 800, {
    wideBottomInset: BAR_BOTTOM_INSET_MIN,
  }),
  layoutCase('compact collapsed 400x800', 400, 800, {
    barProgress: 1,
    wideBottomInset: BAR_BOTTOM_INSET_MIN,
  }),
  layoutCase('compact bar morph 390x844', 390, 844, {
    barProgress: 0.5,
    wideBottomInset: BAR_BOTTOM_INSET_MIN,
  }),
  layoutCase('compact collapsed landscape 844x390', 844, 390, {
    barProgress: 1,
    contentWidth: 390,
    wideBottomInset: BAR_BOTTOM_INSET_MIN,
  }),
  layoutCase('wide 1024x768', 1024, 768, { isWideLayout: true }),
  layoutCase('wide 1024x768 ignores bar progress', 1024, 768, {
    barProgress: 1,
    isWideLayout: true,
  }),
  layoutCase('wide 1194x834', 1194, 834, { isWideLayout: true, wideBottomInset: 25 }),
  layoutCase('wide 768x600', 768, 600, { isWideLayout: true }),
  layoutCase('forceWide 400x800', 400, 800, { forceWide: true }),
  layoutCase('compact expanded 400x800 tall tab bar', 400, 800, {
    tabBarHeight: 132,
    wideBottomInset: BAR_BOTTOM_INSET_MIN,
  }),
]

const channelsFor = (layout: LayoutCase) => ({
  barProgress: { value: layout.barProgress },
  contentWidthShared: { value: layout.contentWidth },
  forceWide: layout.forceWide ?? false,
  fullScreenHeightShared: { value: layout.fullScreenHeight },
  screenWidthShared: { value: layout.screenWidth },
  tabBarHeightShared: { value: layout.tabBarHeight },
  topInsetShared: { value: 0 },
  wideBottomInsetShared: { value: layout.wideBottomInset },
})

const legacyGeometryAt = (layout: LayoutCase, progress: number) =>
  getContainerGeometryStyle({
    barProgress: layout.barProgress,
    contentWidth: layout.contentWidth,
    fullScreenHeight: layout.fullScreenHeight,
    isWideLayout: layout.forceWide ?? layout.isWideLayout ?? false,
    progress,
    screenWidth: layout.screenWidth,
    tabBarHeight: layout.tabBarHeight,
    wideBottomInset: layout.wideBottomInset,
  })

describe('getContainerTransformStyle golden parity with getContainerGeometryStyle', () => {
  const rows = LAYOUTS.flatMap(layout => PROGRESS_STEPS.map(progress => ({ ...layout, progress })))

  test.each(rows)(
    '$label at p=$progress maps the fullscreen box to the legacy rect',
    ({ progress, ...layout }) => {
      const legacy = legacyGeometryAt(layout, progress)
      const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
        progress,
        channelsFor(layout),
      )

      expect(translateX).toBeCloseTo(legacy.left, 9)
      expect(translateX + layout.screenWidth * scaleX).toBeCloseTo(legacy.left + legacy.width, 9)
      expect(translateY).toBeCloseTo(legacy.top, 9)
      expect(translateY + layout.fullScreenHeight * scaleY).toBeCloseTo(
        layout.fullScreenHeight - legacy.bottom,
        9,
      )
    },
  )
})

describe('getFlightSheetRect golden parity with the container transform', () => {
  const rows = LAYOUTS.flatMap(layout => PROGRESS_STEPS.map(progress => ({ ...layout, progress })))

  test.each(rows)(
    '$label at p=$progress gives the exact screen rect and circular corners of the transform',
    ({ progress, ...layout }) => {
      const legacy = legacyGeometryAt(layout, progress)
      const channels = channelsFor(layout)
      const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
        progress,
        channels,
      )
      const rect = getFlightSheetRect(progress, channels)

      expect(rect.left).toBeCloseTo(translateX, 9)
      expect(rect.top).toBeCloseTo(translateY, 9)
      expect(rect.width).toBeCloseTo(layout.screenWidth * scaleX, 9)
      expect(rect.height).toBeCloseTo(layout.fullScreenHeight * scaleY, 9)
      expect(rect.borderRadius).toBeCloseTo(legacy.borderTopLeftRadius, 9)
    },
  )
})

describe('getFlightSheetRect mid-flight tracking (fast-flick model)', () => {
  test.each(LAYOUTS)(
    '$label: height follows progress linearly and matches the container transform at sampled frames',
    layout => {
      const channels = channelsFor(layout)
      const rest = getFlightSheetRect(0, channels)

      for (const p of [0.05, 0.2, 0.4, 0.6, 0.8, 0.95, 1]) {
        const rect = getFlightSheetRect(p, channels)
        const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
          p,
          channels,
        )

        expect(rect.height).toBeCloseTo(
          rest.height + (layout.fullScreenHeight - rest.height) * p,
          9,
        )
        expect(rect.height).toBeCloseTo(layout.fullScreenHeight * scaleY, 9)
        expect(rect.width).toBeCloseTo(layout.screenWidth * scaleX, 9)
        expect(rect.left).toBeCloseTo(translateX, 9)
        expect(rect.top).toBeCloseTo(translateY, 9)
      }
    },
  )
})

describe('getContainerTransformStyle endpoints', () => {
  test.each(LAYOUTS)('$label: p=1 is the exact identity transform', layout => {
    expect(getContainerTransformStyle(1, channelsFor(layout))).toEqual([
      { translateX: 0 },
      { translateY: 0 },
      { scaleX: 1 },
      { scaleY: 1 },
    ])
  })

  test('clamps progress outside [0, 1] to the resting and fullscreen poses', () => {
    const layout = LAYOUTS[0]

    expect(getContainerTransformStyle(-0.5, channelsFor(layout))).toEqual(
      getContainerTransformStyle(0, channelsFor(layout)),
    )
    expect(getContainerTransformStyle(1.5, channelsFor(layout))).toEqual(
      getContainerTransformStyle(1, channelsFor(layout)),
    )
  })
})

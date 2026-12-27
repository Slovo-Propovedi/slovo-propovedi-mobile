import { BAR_BOTTOM_INSET_MIN } from 'shared/ui/layout'
import { getContainerGeometryStyle } from './getContainerGeometryStyle'
import { getContainerTransformStyle } from './getContainerTransformStyle'
import { getGlassCapsuleRadii, GLASS_CAPSULE_MAX_EXTENT_RATIO } from './getGlassCapsuleRadii'

interface LayoutCase {
  barProgress: number
  contentWidth: number
  fullScreenHeight: number
  isWideLayout: boolean
  label: string
  screenWidth: number
  tabBarHeight: number
  wideBottomInset: number
}

const PROGRESS_STEPS = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]

const layoutCase = (
  label: string,
  screenWidth: number,
  fullScreenHeight: number,
  overrides: Partial<LayoutCase> = {},
): LayoutCase => ({
  barProgress: 0,
  contentWidth: screenWidth,
  fullScreenHeight,
  isWideLayout: false,
  label,
  screenWidth,
  tabBarHeight: 98,
  wideBottomInset: BAR_BOTTOM_INSET_MIN,
  ...overrides,
})

const LAYOUTS: LayoutCase[] = [
  layoutCase('compact expanded', 400, 800),
  layoutCase('compact collapsed', 400, 800, { barProgress: 1 }),
  layoutCase('compact bar morph', 390, 844, { barProgress: 0.5 }),
  layoutCase('wide', 1024, 768, { isWideLayout: true }),
]

const channelsFor = (layout: LayoutCase) => ({
  barProgress: { value: layout.barProgress },
  contentWidthShared: { value: layout.contentWidth },
  forceWide: layout.isWideLayout,
  fullScreenHeightShared: { value: layout.fullScreenHeight },
  screenWidthShared: { value: layout.screenWidth },
  tabBarHeightShared: { value: layout.tabBarHeight },
  topInsetShared: { value: 0 },
  wideBottomInsetShared: { value: layout.wideBottomInset },
})

const geometryAt = (layout: LayoutCase, progress: number) =>
  getContainerGeometryStyle({
    barProgress: layout.barProgress,
    contentWidth: layout.contentWidth,
    fullScreenHeight: layout.fullScreenHeight,
    isWideLayout: layout.isWideLayout,
    progress,
    screenWidth: layout.screenWidth,
    tabBarHeight: layout.tabBarHeight,
    wideBottomInset: layout.wideBottomInset,
  })

describe('getGlassCapsuleRadii', () => {
  const rows = LAYOUTS.flatMap(layout => PROGRESS_STEPS.map(progress => ({ ...layout, progress })))

  test('keeps sub-extent headroom below half so SVG never triggers proportional downscale', () => {
    expect(GLASS_CAPSULE_MAX_EXTENT_RATIO).toBeLessThan(0.5)
  })

  const expectedScreenRadius = (layout: LayoutCase, progress: number) => {
    const radii = getGlassCapsuleRadii(progress, channelsFor(layout))
    const legacyRadius = geometryAt(layout, progress).borderTopLeftRadius

    return Math.min(
      legacyRadius,
      GLASS_CAPSULE_MAX_EXTENT_RATIO * layout.screenWidth * radii.scaleX,
      GLASS_CAPSULE_MAX_EXTENT_RATIO * layout.fullScreenHeight * radii.scaleY,
    )
  }

  test.each(rows)(
    '$label at p=$progress compensates rx/ry by the per-axis container scale',
    ({ progress, ...layout }) => {
      const radii = getGlassCapsuleRadii(progress, channelsFor(layout))
      const expected = expectedScreenRadius(layout, progress)

      expect(radii.radius).toBeCloseTo(expected, 9)
      expect(radii.rx * radii.scaleX).toBeCloseTo(expected, 9)
      expect(radii.ry * radii.scaleY).toBeCloseTo(expected, 9)
      expect(radii.rx).toBeCloseTo(expected / radii.scaleX, 9)
      expect(radii.ry).toBeCloseTo(expected / radii.scaleY, 9)
    },
  )

  test.each(rows)(
    '$label at p=$progress locks the SVG capsule rect to the container transform rect',
    ({ progress, ...layout }) => {
      const channels = channelsFor(layout)
      const radii = getGlassCapsuleRadii(progress, channels)
      const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
        progress,
        channels,
      )
      const legacy = geometryAt(layout, progress)

      const screenLeft = translateX
      const screenTop = translateY
      const screenRight = translateX + layout.screenWidth * scaleX
      const screenBottom = translateY + layout.fullScreenHeight * scaleY

      expect(screenLeft).toBeCloseTo(legacy.left, 9)
      expect(screenTop).toBeCloseTo(legacy.top, 9)
      expect(screenRight).toBeCloseTo(legacy.left + legacy.width, 9)
      expect(screenBottom).toBeCloseTo(layout.fullScreenHeight - legacy.bottom, 9)
      // The composed capsule corners stay circular on screen at the legal radius.
      const expected = expectedScreenRadius(layout, progress)

      expect(radii.rx * scaleX).toBeCloseTo(expected, 9)
      expect(radii.ry * scaleY).toBeCloseTo(expected, 9)
    },
  )

  test('starts at the pill radius and reaches zero at the fullscreen rest', () => {
    const layout = LAYOUTS[0]
    const channels = channelsFor(layout)

    // At the pill rest the vertical bound binds: 0.499·H·sy = 0.998·R(0).
    expect(getGlassCapsuleRadii(0, channels).radius).toBeCloseTo(
      24 * 2 * GLASS_CAPSULE_MAX_EXTENT_RATIO,
      9,
    )
    expect(getGlassCapsuleRadii(1, channels).radius).toBe(0)
  })

  test.each(rows)(
    '$label at p=$progress never exceeds 0.499 of the box extents and keeps the screen corner circular',
    ({ progress, ...layout }) => {
      const radii = getGlassCapsuleRadii(progress, channelsFor(layout))

      expect(radii.rx).toBeLessThanOrEqual(layout.screenWidth * 0.499 + 1e-9)
      expect(radii.ry).toBeLessThanOrEqual(layout.fullScreenHeight * 0.499 + 1e-9)
      // Circular screen corner whenever neither local clamp binds (asymmetric
      // tall arc regression); clamped cases still scale both axes together.
      expect(radii.rx * radii.scaleX).toBeCloseTo(radii.ry * radii.scaleY, 9)
    },
  )
})

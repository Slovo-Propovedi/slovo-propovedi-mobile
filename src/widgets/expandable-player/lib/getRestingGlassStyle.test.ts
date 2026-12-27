import {
  BAR_BOTTOM_INSET_MIN,
  BAR_CIRCLE_SIZE,
  BAR_EXPANDED_ISLAND_TOP_MARGIN,
  BAR_OUTER_GAP,
  BAR_PILL_ROW_GAP,
  BAR_ROW_MIN_HEIGHT,
  BAR_SIDE_INSET_COLLAPSED,
  BAR_SIDE_INSET_EXPANDED,
  CONTENT_COLUMN_WIDTH,
  TAB_BAR_ISLAND_HEIGHT,
  WIDE_MINI_PLAYER_MAX_WIDTH,
} from 'shared/ui/layout'
import { PLAYER_SIZES } from 'shared/ui/theme'
import { getFlightSheetRect } from './getFlightSheetRect'
import { getRestingGlassStyle } from './getRestingGlassStyle'
import { getRestingTransformStyle } from './getRestingTransformStyle'

const PILL_RADIUS = PLAYER_SIZES.miniPlayerHeight / 2
// The collapsed pill fills the uniform one-line row: its radius and top follow
// the mini player height shared by the tab and search circles.
const COLLAPSED_PILL_RADIUS = TAB_BAR_ISLAND_HEIGHT / 2
const EXPANDED_BOTTOM = 98 - BAR_EXPANDED_ISLAND_TOP_MARGIN + BAR_PILL_ROW_GAP
const COLLAPSED_BOTTOM = 98 - BAR_ROW_MIN_HEIGHT
const COLLAPSED_SIDE_INSET = BAR_SIDE_INSET_COLLAPSED + BAR_CIRCLE_SIZE + BAR_OUTER_GAP

describe('getRestingGlassStyle', () => {
  const common = {
    barCollapsed: false,
    fullScreenHeight: 800,
    screenWidth: 400,
    tabBarHeight: 98,
    wideBottomInset: 0,
  }

  test('expanded bar: returns the detached pill above the tab row', () => {
    const style = getRestingGlassStyle({ expanded: false, ...common })

    expect(style).toEqual({
      borderBottomLeftRadius: PILL_RADIUS,
      borderBottomRightRadius: PILL_RADIUS,
      borderTopLeftRadius: PILL_RADIUS,
      borderTopRightRadius: PILL_RADIUS,
      height: PLAYER_SIZES.miniPlayerHeight,
      left: BAR_SIDE_INSET_EXPANDED,
      top: 800 - EXPANDED_BOTTOM - PLAYER_SIZES.miniPlayerHeight,
      width: 400 - BAR_SIDE_INSET_EXPANDED * 2,
    })
  })

  test('expanded bar: centers the pill on the islands row content in the column', () => {
    const columnInset = (800 - CONTENT_COLUMN_WIDTH) / 2
    const style = getRestingGlassStyle({
      barCollapsed: false,
      expanded: false,
      fullScreenHeight: 800,
      screenWidth: 800,
      tabBarHeight: 98,
      wideBottomInset: 0,
    })

    expect(style).toEqual({
      borderBottomLeftRadius: PILL_RADIUS,
      borderBottomRightRadius: PILL_RADIUS,
      borderTopLeftRadius: PILL_RADIUS,
      borderTopRightRadius: PILL_RADIUS,
      height: PLAYER_SIZES.miniPlayerHeight,
      left: columnInset + BAR_SIDE_INSET_EXPANDED,
      top: 800 - EXPANDED_BOTTOM - PLAYER_SIZES.miniPlayerHeight,
      width: CONTENT_COLUMN_WIDTH - BAR_SIDE_INSET_EXPANDED * 2,
    })
  })

  test.each([400, 800])(
    'expanded bar: pill edges equal the islands row content at %ipx',
    screenWidth => {
      const rowLeft = Math.max(0, (screenWidth - CONTENT_COLUMN_WIDTH) / 2)
      const rowContentLeft = rowLeft + BAR_SIDE_INSET_EXPANDED
      const rowContentWidth =
        Math.min(screenWidth, CONTENT_COLUMN_WIDTH) - BAR_SIDE_INSET_EXPANDED * 2
      const style = getRestingGlassStyle({
        barCollapsed: false,
        expanded: false,
        fullScreenHeight: 800,
        screenWidth,
        tabBarHeight: 98,
        wideBottomInset: 0,
      })

      expect(style.left).toBe(rowContentLeft)
      expect(style.width).toBe(rowContentWidth)
    },
  )

  test('collapsed bar: sits in the row between the tab circle and the search circle', () => {
    const style = getRestingGlassStyle({ ...common, barCollapsed: true, expanded: false })

    expect(style).toEqual({
      borderBottomLeftRadius: COLLAPSED_PILL_RADIUS,
      borderBottomRightRadius: COLLAPSED_PILL_RADIUS,
      borderTopLeftRadius: COLLAPSED_PILL_RADIUS,
      borderTopRightRadius: COLLAPSED_PILL_RADIUS,
      height: TAB_BAR_ISLAND_HEIGHT,
      left: COLLAPSED_SIDE_INSET,
      top: 800 - COLLAPSED_BOTTOM - TAB_BAR_ISLAND_HEIGHT,
      width: 400 - COLLAPSED_SIDE_INSET * 2,
    })
  })

  test('collapsed bar: keeps the pill inside the centered column on large screens', () => {
    const columnInset = (800 - CONTENT_COLUMN_WIDTH) / 2
    const style = getRestingGlassStyle({
      barCollapsed: true,
      expanded: false,
      fullScreenHeight: 800,
      screenWidth: 800,
      tabBarHeight: 98,
      wideBottomInset: 0,
    })

    expect(style).toEqual({
      borderBottomLeftRadius: COLLAPSED_PILL_RADIUS,
      borderBottomRightRadius: COLLAPSED_PILL_RADIUS,
      borderTopLeftRadius: COLLAPSED_PILL_RADIUS,
      borderTopRightRadius: COLLAPSED_PILL_RADIUS,
      height: TAB_BAR_ISLAND_HEIGHT,
      left: columnInset + COLLAPSED_SIDE_INSET,
      top: 800 - COLLAPSED_BOTTOM - TAB_BAR_ISLAND_HEIGHT,
      width: 800 - (columnInset + COLLAPSED_SIDE_INSET) * 2,
    })
  })

  test('expanded player: returns fullscreen geometry with zero radii regardless of the bar', () => {
    const style = getRestingGlassStyle({ ...common, barCollapsed: true, expanded: true })

    expect(style).toEqual({
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 0,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      height: 800,
      left: 0,
      top: 0,
      width: 400,
    })
  })
})

describe('getRestingGlassStyle wide layout', () => {
  const WIDE_PILL_RADIUS = PLAYER_SIZES.wideMiniPlayerHeight / 2

  test.each([{ bottom: BAR_BOTTOM_INSET_MIN }, { bottom: 20 }, { bottom: 25 }])(
    'rests in the centered column on the chrome bottom inset ($bottom)',
    ({ bottom }) => {
      const screenWidth = 1194
      const pillInset = (screenWidth - WIDE_MINI_PLAYER_MAX_WIDTH) / 2
      const style = getRestingGlassStyle({
        // The one-line driver may have collapsed the bottom row while scrolling;
        // the wide pill must still rest in its expanded top-island pose.
        barCollapsed: true,
        expanded: false,
        fullScreenHeight: 800,
        isWideLayout: true,
        screenWidth,
        tabBarHeight: 98,
        wideBottomInset: bottom,
      })

      expect(style).toEqual({
        borderBottomLeftRadius: WIDE_PILL_RADIUS,
        borderBottomRightRadius: WIDE_PILL_RADIUS,
        borderTopLeftRadius: WIDE_PILL_RADIUS,
        borderTopRightRadius: WIDE_PILL_RADIUS,
        height: PLAYER_SIZES.wideMiniPlayerHeight,
        left: pillInset,
        top: 800 - bottom - PLAYER_SIZES.wideMiniPlayerHeight,
        width: WIDE_MINI_PLAYER_MAX_WIDTH,
      })
    },
  )
})

interface EndpointCase {
  barCollapsed: boolean
  contentWidth: number
  fullScreenHeight: number
  isWideLayout: boolean
  label: string
  screenWidth: number
  tabBarHeight: number
  wideBottomInset: number
}

const ENDPOINT_CASES: EndpointCase[] = [
  {
    barCollapsed: false,
    contentWidth: 400,
    fullScreenHeight: 800,
    isWideLayout: false,
    label: 'compact expanded bar 400x800',
    screenWidth: 400,
    tabBarHeight: 98,
    wideBottomInset: 12,
  },
  {
    barCollapsed: true,
    contentWidth: 400,
    fullScreenHeight: 800,
    isWideLayout: false,
    label: 'compact collapsed bar 400x800',
    screenWidth: 400,
    tabBarHeight: 98,
    wideBottomInset: 12,
  },
  {
    barCollapsed: true,
    contentWidth: 390,
    fullScreenHeight: 390,
    isWideLayout: false,
    label: 'compact collapsed landscape 844x390',
    screenWidth: 844,
    tabBarHeight: 98,
    wideBottomInset: 12,
  },
  {
    barCollapsed: false,
    contentWidth: 800,
    fullScreenHeight: 800,
    isWideLayout: false,
    label: 'compact tall tab bar 400x800',
    screenWidth: 400,
    tabBarHeight: 132,
    wideBottomInset: 12,
  },
  {
    barCollapsed: false,
    contentWidth: 768,
    fullScreenHeight: 768,
    isWideLayout: true,
    label: 'wide 1024x768',
    screenWidth: 1024,
    tabBarHeight: 98,
    wideBottomInset: 20,
  },
  {
    barCollapsed: true,
    contentWidth: 834,
    fullScreenHeight: 834,
    isWideLayout: true,
    label: 'wide 1194x834 collapsed bar',
    screenWidth: 1194,
    tabBarHeight: 98,
    wideBottomInset: 25,
  },
]

const channelsFor = (endpoint: EndpointCase) => ({
  barProgress: { value: endpoint.barCollapsed ? 1 : 0 },
  contentWidthShared: { value: endpoint.contentWidth },
  forceWide: false,
  fullScreenHeightShared: { value: endpoint.fullScreenHeight },
  screenWidthShared: { value: endpoint.screenWidth },
  tabBarHeightShared: { value: endpoint.tabBarHeight },
  wideBottomInsetShared: { value: endpoint.wideBottomInset },
})

const restingGlassRect = (endpoint: EndpointCase, expanded: boolean) => {
  const style = getRestingGlassStyle({
    barCollapsed: endpoint.barCollapsed,
    contentWidth: endpoint.contentWidth,
    expanded,
    fullScreenHeight: endpoint.fullScreenHeight,
    isWideLayout: endpoint.isWideLayout,
    screenWidth: endpoint.screenWidth,
    tabBarHeight: endpoint.tabBarHeight,
    wideBottomInset: endpoint.wideBottomInset,
  })

  return {
    borderRadius: style.borderTopLeftRadius,
    height: 'height' in style ? style.height : undefined,
    left: style.left,
    top: style.top,
    width: style.width,
  }
}

const composedTransformRect = (endpoint: EndpointCase, expanded: boolean) => {
  const { transform } = getRestingTransformStyle({
    barCollapsed: endpoint.barCollapsed,
    contentWidth: endpoint.contentWidth,
    expanded,
    fullScreenHeight: endpoint.fullScreenHeight,
    isWideLayout: endpoint.isWideLayout,
    screenWidth: endpoint.screenWidth,
    tabBarHeight: endpoint.tabBarHeight,
    wideBottomInset: endpoint.wideBottomInset,
  })
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = transform

  return {
    height: endpoint.fullScreenHeight * scaleY,
    left: translateX,
    top: translateY,
    width: endpoint.screenWidth * scaleX,
  }
}

describe('flight glass endpoint continuity', () => {
  test.each(ENDPOINT_CASES)(
    '$label: collapsed resting glass rect equals the flight rect at p=0',
    endpoint => {
      const flight = getFlightSheetRect(0, channelsFor(endpoint))
      const glass = restingGlassRect(endpoint, false)
      const resting = composedTransformRect(endpoint, false)

      expect(flight.height).toBeCloseTo(resting.height, 9)
      expect(flight.left).toBeCloseTo(resting.left, 9)
      expect(flight.top).toBeCloseTo(resting.top, 9)
      expect(flight.width).toBeCloseTo(resting.width, 9)
      expect(glass.height).toBeCloseTo(flight.height, 9)
      expect(glass.left).toBeCloseTo(flight.left, 9)
      expect(glass.top).toBeCloseTo(flight.top, 9)
      expect(glass.width).toBeCloseTo(flight.width, 9)
      expect(glass.borderRadius).toBeCloseTo(flight.borderRadius, 9)
    },
  )

  test.each(ENDPOINT_CASES)(
    '$label: expanded resting glass rect equals the flight rect at p=1',
    endpoint => {
      const flight = getFlightSheetRect(1, channelsFor(endpoint))
      const glass = restingGlassRect(endpoint, true)
      const resting = composedTransformRect(endpoint, true)

      expect(flight.height).toBeCloseTo(resting.height, 9)
      expect(flight.left).toBeCloseTo(resting.left, 9)
      expect(flight.top).toBeCloseTo(resting.top, 9)
      expect(flight.width).toBeCloseTo(resting.width, 9)
      expect(glass.height).toBeCloseTo(flight.height, 9)
      expect(glass.left).toBeCloseTo(flight.left, 9)
      expect(glass.top).toBeCloseTo(flight.top, 9)
      expect(glass.width).toBeCloseTo(flight.width, 9)
      expect(glass.borderRadius).toBeCloseTo(flight.borderRadius, 9)
    },
  )
})

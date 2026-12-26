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
import { getContainerTransformStyle } from './getContainerTransformStyle'
import { getMiniPlayerGeometry } from './getMiniPlayerGeometry'
import { getRestingTransformStyle } from './getRestingTransformStyle'

const IDENTITY = [{ translateX: 0 }, { translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }]

const EXPANDED_BOTTOM = 98 - BAR_EXPANDED_ISLAND_TOP_MARGIN + BAR_PILL_ROW_GAP
const COLLAPSED_BOTTOM = 98 - BAR_ROW_MIN_HEIGHT
const COLLAPSED_SIDE_INSET = BAR_SIDE_INSET_COLLAPSED + BAR_CIRCLE_SIZE + BAR_OUTER_GAP

const composedRect = (
  screenWidth: number,
  fullScreenHeight: number,
  transform: ReturnType<typeof getRestingTransformStyle>['transform'],
) => {
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = transform

  return {
    height: fullScreenHeight * scaleY,
    left: translateX,
    top: translateY,
    width: screenWidth * scaleX,
  }
}

const expectRectClose = (
  rect: { height: number; left: number; top: number; width: number },
  expected: { height: number; left: number; top: number; width: number },
) => {
  expect(rect.height).toBeCloseTo(expected.height, 9)
  expect(rect.left).toBeCloseTo(expected.left, 9)
  expect(rect.top).toBeCloseTo(expected.top, 9)
  expect(rect.width).toBeCloseTo(expected.width, 9)
}

describe('getRestingTransformStyle', () => {
  const common = {
    barCollapsed: false,
    fullScreenHeight: 800,
    screenWidth: 400,
    tabBarHeight: 98,
    wideBottomInset: 0,
  }

  test('expanded bar: maps the fullscreen box onto the detached pill rect', () => {
    const style = getRestingTransformStyle({ expanded: false, ...common })

    const animated = getContainerTransformStyle(0, {
      barProgress: { value: 0 },
      contentWidthShared: { value: 400 },
      forceWide: false,
      fullScreenHeightShared: { value: 800 },
      screenWidthShared: { value: 400 },
      tabBarHeightShared: { value: 98 },
      wideBottomInsetShared: { value: 0 },
    })
    const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = style.transform
    const [
      { translateX: animatedX },
      { translateY: animatedY },
      { scaleX: animatedScaleX },
      { scaleY: animatedScaleY },
    ] = animated

    expect(translateX).toBeCloseTo(animatedX, 9)
    expect(translateY).toBeCloseTo(animatedY, 9)
    expect(scaleX).toBeCloseTo(animatedScaleX, 9)
    expect(scaleY).toBeCloseTo(animatedScaleY, 9)
    expectRectClose(composedRect(400, 800, style.transform), {
      height: PLAYER_SIZES.miniPlayerHeight,
      left: BAR_SIDE_INSET_EXPANDED,
      top: 800 - EXPANDED_BOTTOM - PLAYER_SIZES.miniPlayerHeight,
      width: 400 - BAR_SIDE_INSET_EXPANDED * 2,
    })
  })

  test('expanded bar: centers the pill on the islands row content in the column', () => {
    const columnInset = (800 - CONTENT_COLUMN_WIDTH) / 2
    const style = getRestingTransformStyle({
      barCollapsed: false,
      expanded: false,
      fullScreenHeight: 800,
      screenWidth: 800,
      tabBarHeight: 98,
      wideBottomInset: 0,
    })

    expectRectClose(composedRect(800, 800, style.transform), {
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
      const style = getRestingTransformStyle({
        barCollapsed: false,
        expanded: false,
        fullScreenHeight: 800,
        screenWidth,
        tabBarHeight: 98,
        wideBottomInset: 0,
      })
      const rect = composedRect(screenWidth, 800, style.transform)

      expect(rect.left).toBe(rowContentLeft)
      expect(rect.width).toBe(rowContentWidth)
    },
  )

  test('collapsed bar: sits in the row between the tab circle and the search circle', () => {
    const style = getRestingTransformStyle({ ...common, barCollapsed: true, expanded: false })

    expectRectClose(composedRect(400, 800, style.transform), {
      height: TAB_BAR_ISLAND_HEIGHT,
      left: COLLAPSED_SIDE_INSET,
      top: 800 - COLLAPSED_BOTTOM - TAB_BAR_ISLAND_HEIGHT,
      width: 400 - COLLAPSED_SIDE_INSET * 2,
    })
  })

  test('collapsed bar: keeps the pill inside the centered column on large screens', () => {
    const columnInset = (800 - CONTENT_COLUMN_WIDTH) / 2
    const style = getRestingTransformStyle({
      barCollapsed: true,
      expanded: false,
      fullScreenHeight: 800,
      screenWidth: 800,
      tabBarHeight: 98,
      wideBottomInset: 0,
    })

    expectRectClose(composedRect(800, 800, style.transform), {
      height: TAB_BAR_ISLAND_HEIGHT,
      left: columnInset + COLLAPSED_SIDE_INSET,
      top: 800 - COLLAPSED_BOTTOM - TAB_BAR_ISLAND_HEIGHT,
      width: 800 - (columnInset + COLLAPSED_SIDE_INSET) * 2,
    })
  })

  test('expanded player: returns the exact identity transform regardless of the bar', () => {
    const style = getRestingTransformStyle({ ...common, barCollapsed: true, expanded: true })

    expect(style.transform).toEqual(IDENTITY)
  })

  test('the collapsed transform matches the mini pill geometry for every layout', () => {
    for (const isWideLayout of [false, true]) {
      const screenWidth = isWideLayout ? 1024 : 400
      const input = {
        barCollapsed: false,
        contentWidth: 390,
        expanded: false,
        fullScreenHeight: 800,
        isWideLayout,
        screenWidth,
        tabBarHeight: 98,
        wideBottomInset: 20,
      }
      const pill = getMiniPlayerGeometry({ ...input, barProgress: 0 })
      const rect = composedRect(screenWidth, 800, getRestingTransformStyle(input).transform)

      expectRectClose(rect, {
        height: pill.height,
        left: pill.left,
        top: pill.top,
        width: pill.width,
      })
    }
  })
})

describe('getRestingTransformStyle wide layout', () => {
  test.each([{ bottom: BAR_BOTTOM_INSET_MIN }, { bottom: 20 }, { bottom: 25 }])(
    'rests in the centered column on the chrome bottom inset ($bottom)',
    ({ bottom }) => {
      const screenWidth = 1194
      const pillInset = (screenWidth - WIDE_MINI_PLAYER_MAX_WIDTH) / 2
      const style = getRestingTransformStyle({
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

      expectRectClose(composedRect(screenWidth, 800, style.transform), {
        height: PLAYER_SIZES.wideMiniPlayerHeight,
        left: pillInset,
        top: 800 - bottom - PLAYER_SIZES.wideMiniPlayerHeight,
        width: WIDE_MINI_PLAYER_MAX_WIDTH,
      })
    },
  )
})

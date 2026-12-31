import { StyleSheet } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import {
  FULLSCREEN_ARTWORK_MAX_WIDTH,
  getFullscreenArtworkSize,
  SIDE_ARTWORK_MAX_SIZE,
  SIDE_ARTWORK_MIN_BAND,
  SIDE_ARTWORK_TITLE_GAP,
} from '../../lib/fullscreenArtworkFit'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { getFullscreenFavoritesRect } from '../../lib/queueMorphGeometry'
import {
  getWideArtworkFitCap,
  getWideFullscreenColumnWidth,
  getWidePlayerComposition,
  getWideQueueContentShiftX,
  getWideQueuePanelWidth,
  getWideQueuePanelWindowX,
  WIDE_FULLSCREEN_ARTWORK_MAX,
} from '../../lib/wideFullscreenPlayerLayout'
import { getExpandArtworkFlightFromChannels } from '../ExpandablePlayer/getExpandArtworkFlightFromChannels'
import { getExpandTitleFlightFromChannels } from '../ExpandablePlayer/getExpandTitleFlightFromChannels'
import { getFullscreenTransportGeometry } from '../ExpandablePlayer/getFullscreenTransportGeometry'
import { headerControlTop } from './expandedControlsStyles'
import { expandedLayoutStyles } from './expandedLayoutStyles'
import { FAVORITE_CLUSTER_WIDTH } from './favoriteButtonStyles'
import { playerLateralGutterEdge } from './playerLateralGutter'
import { getFullscreenMiddleArea } from './useFullscreenCollapseStyles'

describe('fullscreen artwork square', () => {
  test('takes 62% of the width but never more than the desktop cap', () => {
    const style = StyleSheet.flatten(expandedLayoutStyles.fullscreenArtwork)

    expect(style?.width).toBe('62%')
    expect(style?.maxWidth).toBe(480)
    expect(style?.aspectRatio).toBe(1)
  })

  test('derives the min-capped pixel size from the shared ratio', () => {
    expect(getFullscreenArtworkSize(400)).toBe(248)
    expect(getFullscreenArtworkSize(1000)).toBe(480)
  })

  test('caps the square by the available middle-area height in landscape, leaving portrait on the width ratio', () => {
    const landscape = { height: 390, width: 844 }
    const middle = getFullscreenMiddleArea(landscape, 12, 1)
    const size = getFullscreenArtworkSize(landscape.width, middle.height)

    expect(middle.height).toBeGreaterThan(0)
    expect(size).toBeLessThanOrEqual(middle.height)
    expect(size).toBeLessThan(landscape.width * 0.62)

    const portrait = { height: 844, width: 390 }
    const portraitMiddle = getFullscreenMiddleArea(portrait, 12, 1)

    expect(getFullscreenArtworkSize(portrait.width, portraitMiddle.height)).toBe(
      portrait.width * 0.62,
    )
  })

  test('caps the wide artwork at the wide maximum while keeping the narrow size math', () => {
    const middle = getFullscreenMiddleArea({ height: 1200, width: 1440 }, 20, 1)
    const base = {
      fontScale: 1,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      middleAreaHeight: middle.height,
      width: 1440,
    }
    const narrow = getFullscreenArtworkFit(base)
    const wide = getFullscreenArtworkFit({ ...base, wide: true })
    const composition = getWidePlayerComposition(1440)

    expect(narrow.layout).toBe('top')
    expect(narrow.size).toBe(FULLSCREEN_ARTWORK_MAX_WIDTH)
    expect(wide.size).toBe(WIDE_FULLSCREEN_ARTWORK_MAX)
    // Wide fit coordinates are composition-local; persistent painters add offsetX.
    expect(wide.left).toBe((composition.width - WIDE_FULLSCREEN_ARTWORK_MAX) / 2)
    expect(wide.centerX).toBe(composition.width / 2)
    const titledColumnWidth = getWideFullscreenColumnWidth(1440)
    // Native-wide (APP_MAX_CONTENT_WIDTH undefined) must still cap the slot row
    // at the centered dynamic column, while the narrow row keeps the full parent.
    expect(narrow.titleSlotLeft).toBe(32)
    expect(narrow.titleSlotWidth).toBe(1440 - 64 - FAVORITE_CLUSTER_WIDTH)
    expect(wide.titleSlotLeft).toBe((composition.width - titledColumnWidth) / 2)
    expect(wide.titleSlotWidth).toBe(titledColumnWidth - FAVORITE_CLUSTER_WIDTH)
  })

  test.each([768, 960, 1024, 1440, 2560])(
    '%i: wide slots stay in the composition, the dynamic column and clear the open queue panel',
    WINDOW_WIDTH => {
      const WINDOW_HEIGHT = 600
      const wideBottomInset = 20
      const gutter = playerLateralGutterEdge(0)
      const composition = getWidePlayerComposition(WINDOW_WIDTH)
      const columnWidth = getWideFullscreenColumnWidth(WINDOW_WIDTH)
      const columnLeft = (WINDOW_WIDTH - columnWidth) / 2
      const columnRight = columnLeft + columnWidth
      const compositionRight = composition.offsetX + composition.width
      const middle = getFullscreenMiddleArea(
        { height: WINDOW_HEIGHT, width: WINDOW_WIDTH },
        wideBottomInset,
        1,
      )
      const fit = getFullscreenArtworkFit({
        fontScale: 1,
        insetsLeft: 0,
        insetsRight: 0,
        insetsTop: 0,
        middleAreaHeight: middle.height,
        wide: true,
        width: WINDOW_WIDTH,
      })
      const favorites = getFullscreenFavoritesRect({
        fontScale: 1,
        fullScreenHeight: WINDOW_HEIGHT,
        insetsLeft: 0,
        insetsRight: 0,
        insetsTop: 0,
        screenWidth: WINDOW_WIDTH,
        wide: true,
        wideBottomInset,
      })
      const transport = getFullscreenTransportGeometry({
        bottomInset: wideBottomInset,
        fullScreenHeight: WINDOW_HEIGHT,
        insetsLeft: 0,
        insetsRight: 0,
        screenWidth: WINDOW_WIDTH,
        wide: true,
      })
      const panelWidth = getWideQueuePanelWidth(WINDOW_WIDTH)
      const panelWindowX = getWideQueuePanelWindowX(WINDOW_WIDTH, 1)
      const shiftX = getWideQueueContentShiftX(1, panelWidth)
      const shiftedRight = columnRight + shiftX
      const fitWindowLeft = fit.left + composition.offsetX
      const shiftedArtworkRight = fitWindowLeft + fit.size + shiftX
      const artworkCap = getWideArtworkFitCap(WINDOW_WIDTH)
      const geometry = {
        barProgress: makeMutable(0),
        contentWidthShared: makeMutable(WINDOW_WIDTH),
        fontScaleShared: makeMutable(1),
        forceWide: false,
        fullScreenHeightShared: makeMutable(WINDOW_HEIGHT),
        leftInsetShared: makeMutable(0),
        nonTouch: false,
        rightInsetShared: makeMutable(0),
        screenWidthShared: makeMutable(WINDOW_WIDTH),
        tabBarHeightShared: makeMutable(98),
        topInsetShared: makeMutable(0),
        wideBottomInsetShared: makeMutable(wideBottomInset),
      }
      const artworkFlight = getExpandArtworkFlightFromChannels(geometry)
      const titleFlight = getExpandTitleFlightFromChannels(geometry)

      // Fit/slot helpers are composition-local; persistent slots are window-absolute.
      expect(fit.titleSlotLeft + composition.offsetX).toBe(columnLeft)
      expect(artworkFlight.endCenterX).toBeCloseTo(fit.centerX + composition.offsetX, 6)
      expect(fitWindowLeft).toBeGreaterThanOrEqual(composition.offsetX)
      expect(artworkFlight.endCenterX).toBeCloseTo(fitWindowLeft + fit.size / 2, 6)
      expect(titleFlight.fullRect.left).toBe(fit.titleSlotLeft + composition.offsetX)
      expect(titleFlight.fullRect.width).toBe(fit.titleSlotWidth)
      expect(favorites.left).toBe(titleFlight.fullRect.left + titleFlight.fullRect.width)
      expect(favorites.left).toBeGreaterThanOrEqual(columnLeft)
      expect(favorites.left + favorites.width).toBe(columnRight)
      expect(transport.contentLeft).toBe(columnLeft)
      expect(transport.contentWidth).toBe(columnWidth)
      expect(transport.contentLeft + transport.contentWidth).toBe(columnRight)
      // The whole composition (panel + shifted content) stays inside its frame.
      expect(fitWindowLeft).toBeGreaterThanOrEqual(composition.offsetX)
      expect(fitWindowLeft + fit.size).toBeLessThanOrEqual(compositionRight)
      expect(columnLeft).toBeGreaterThanOrEqual(composition.offsetX)
      expect(columnRight).toBeLessThanOrEqual(compositionRight)
      expect(panelWindowX + panelWidth).toBeLessThanOrEqual(compositionRight)
      expect(fit.size).toBeLessThanOrEqual(artworkCap)
      expect(fit.size).toBeLessThanOrEqual(WIDE_FULLSCREEN_ARTWORK_MAX)
      expect(shiftedRight + gutter).toBeLessThanOrEqual(panelWindowX)
      expect(shiftedArtworkRight).toBeLessThanOrEqual(panelWindowX)
    },
  )

  test('offers a wide artwork slot cap matching the wide fit maximum', () => {
    expect(StyleSheet.flatten(expandedLayoutStyles.fullscreenArtworkWide)?.maxWidth).toBe(
      WIDE_FULLSCREEN_ARTWORK_MAX,
    )
  })

  const landscapeGeometry = () => ({
    barProgress: makeMutable(0),
    contentWidthShared: makeMutable(844),
    fontScaleShared: makeMutable(1),
    forceWide: false,
    fullScreenHeightShared: makeMutable(390),
    leftInsetShared: makeMutable(0),
    nonTouch: false,
    rightInsetShared: makeMutable(0),
    screenWidthShared: makeMutable(844),
    tabBarHeightShared: makeMutable(98),
    topInsetShared: makeMutable(0),
    wideBottomInsetShared: makeMutable(12),
  })

  test('switches landscape to the side-by-side layout with a meaningful artwork, left of the title block', () => {
    const geometry = landscapeGeometry()
    const middle = getFullscreenMiddleArea({ height: 390, width: 844 }, 12, 1)
    const fit = getFullscreenArtworkFit({
      fontScale: 1,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      middleAreaHeight: middle.height,
      width: 844,
    })

    expect(fit.bandHeight).toBeLessThan(SIDE_ARTWORK_MIN_BAND)
    expect(fit.layout).toBe('side')
    // Never hidden/zero: a meaningful square capped at the side cap, not the tiny band.
    expect(fit.size).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET)
    expect(fit.size).toBeLessThanOrEqual(SIDE_ARTWORK_MAX_SIZE)
    expect(fit.size).toBeGreaterThan(fit.bandHeight)
    expect(fit.left).toBe(32)
    expect(fit.titleSlotLeft).toBe(fit.left + fit.size + SIDE_ARTWORK_TITLE_GAP)
    expect(fit.top).toBe(fit.centerY - fit.size / 2)

    const flight = getExpandArtworkFlightFromChannels(geometry)
    const titleFlight = getExpandTitleFlightFromChannels(geometry)

    expect(flight.fullSize).toBe(fit.size)
    expect(flight.endCenterX).toBe(fit.centerX)
    expect(flight.endCenterY).toBe(fit.centerY)
    expect(titleFlight.fullRect.left).toBe(fit.titleSlotLeft)
    expect(titleFlight.fullRect.width).toBe(fit.titleSlotWidth)
    expect(titleFlight.fullRect.left).toBeGreaterThan(fit.left + fit.size)
  })

  test('keeps adequate bands top-centred (tablet landscape) between the header zone and the title clearance', () => {
    const middle = getFullscreenMiddleArea({ height: 768, width: 1024 }, 12, 1)
    const fit = getFullscreenArtworkFit({
      fontScale: 1,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      middleAreaHeight: middle.height,
      width: 1024,
    })
    const topInset = headerControlTop(0) + MIN_TOUCH_TARGET
    const clearance = INDENTS.medium

    expect(fit.bandHeight).toBeGreaterThanOrEqual(SIDE_ARTWORK_MIN_BAND)
    expect(fit.layout).toBe('top')
    expect(fit.top).toBeGreaterThanOrEqual(topInset)
    expect(fit.top + fit.size).toBeLessThanOrEqual(middle.height - clearance)
    expect(fit.titleSlotLeft).toBe(32)
  })

  test('never hides the artwork: a collapsed band still yields a side-by-side square', () => {
    const fit = getFullscreenArtworkFit({
      fontScale: 1,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      middleAreaHeight: 0,
      width: 484,
    })

    expect(fit.layout).toBe('side')
    expect(fit.size).toBeGreaterThan(0)
  })

  test('leaves the portrait cover top-centred on the width ratio (unchanged)', () => {
    const geometry = {
      barProgress: makeMutable(0),
      contentWidthShared: makeMutable(390),
      fontScaleShared: makeMutable(1),
      forceWide: false,
      fullScreenHeightShared: makeMutable(844),
      leftInsetShared: makeMutable(0),
      nonTouch: false,
      rightInsetShared: makeMutable(0),
      screenWidthShared: makeMutable(390),
      tabBarHeightShared: makeMutable(98),
      topInsetShared: makeMutable(0),
      wideBottomInsetShared: makeMutable(12),
    }
    const middle = getFullscreenMiddleArea({ height: 844, width: 390 }, 12, 1)
    const fit = getFullscreenArtworkFit({
      fontScale: 1,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      middleAreaHeight: middle.height,
      width: 390,
    })
    const flight = getExpandArtworkFlightFromChannels(geometry)

    expect(fit.layout).toBe('top')
    expect(flight.fullSize).toBe(390 * 0.62)
    expect(flight.fullSize).toBe(fit.size)
    expect(flight.endCenterX).toBe(195)
  })
})

describe('fullscreen header stacking', () => {
  test('lifts the header chrome above the middle area so its buttons stay tappable', () => {
    const style = StyleSheet.flatten(expandedLayoutStyles.headerGroup)

    expect(style?.zIndex).toBeGreaterThan(0)
  })
})

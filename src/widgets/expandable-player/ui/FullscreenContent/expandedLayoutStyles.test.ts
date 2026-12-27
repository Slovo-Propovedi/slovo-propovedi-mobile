import { StyleSheet } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { getFullscreenArtworkSize } from '../../lib/fullscreenArtworkFit'
import { getExpandArtworkFlightFromChannels } from '../ExpandablePlayer/getExpandArtworkFlightFromChannels'
import { headerControlTop } from './expandedControlsStyles'
import { expandedLayoutStyles } from './expandedLayoutStyles'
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

  test('keeps the flight cover between the header zone and the title clearance in landscape', () => {
    const geometry = {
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
    }
    const middle = getFullscreenMiddleArea({ height: 390, width: 844 }, 12, 1)
    const topInset = headerControlTop(0) + MIN_TOUCH_TARGET
    const clearance = INDENTS.medium
    const flight = getExpandArtworkFlightFromChannels(geometry)
    const top = flight.endCenterY - flight.fullSize / 2
    const bottom = flight.endCenterY + flight.fullSize / 2

    expect(top).toBeGreaterThanOrEqual(topInset)
    expect(bottom).toBeLessThanOrEqual(middle.height - clearance)
    expect(flight.fullSize).toBe(Math.min(844 * 0.62, 480, middle.height - topInset - clearance))
    // Centred in the adjusted band: equal air above and below inside it.
    expect(top - topInset).toBeCloseTo(middle.height - clearance - bottom, 5)
  })

  test('leaves the portrait cover on the width ratio', () => {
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
    const flight = getExpandArtworkFlightFromChannels(geometry)

    expect(flight.fullSize).toBe(390 * 0.62)
  })
})

describe('fullscreen header stacking', () => {
  test('lifts the header chrome above the middle area so its buttons stay tappable', () => {
    const style = StyleSheet.flatten(expandedLayoutStyles.headerGroup)

    expect(style?.zIndex).toBeGreaterThan(0)
  })
})

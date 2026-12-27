import { StyleSheet } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { getExpandArtworkFlightFromChannels } from '../ExpandablePlayer/getExpandArtworkFlightFromChannels'
import { expandedLayoutStyles, getFullscreenArtworkSize } from './expandedLayoutStyles'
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

  test('keeps the flight cover square inside the landscape middle area', () => {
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
      wideBottomInsetShared: makeMutable(12),
    }
    const middle = getFullscreenMiddleArea({ height: 390, width: 844 }, 12, 1)
    const flight = getExpandArtworkFlightFromChannels(geometry)

    expect(flight.fullSize).toBe(getFullscreenArtworkSize(844, middle.height))
    expect(flight.fullSize).toBeLessThanOrEqual(middle.height)
    expect(flight.endCenterY + flight.fullSize / 2).toBeLessThanOrEqual(middle.height)
  })
})

describe('fullscreen header stacking', () => {
  test('lifts the header chrome above the middle area so its buttons stay tappable', () => {
    const style = StyleSheet.flatten(expandedLayoutStyles.headerGroup)

    expect(style?.zIndex).toBeGreaterThan(0)
  })
})

import { makeMutable } from 'react-native-reanimated'
import { MORPH_ARTWORK_END } from '../../lib/getMorphPoses'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import { getFullscreenFavoritesRect, getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getExpandFavoritesPose } from './expandFavoritesPose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getQueueFavoritesLocalPose } from './queueFavoritesPose'

const PANEL_WIDTH = 400

const makeGeometry = (): ExpandFlightGeometry => ({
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
})

describe('getQueueFavoritesLocalPose — wide fullscreen layout', () => {
  test('keeps the fullscreen favorites pose and shifts it with the queue panel', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const base = getExpandFavoritesPose(1, flight, geometry)

    for (const morphQ of [0, 1, 2]) {
      const queueFlight = getQueueFlightOffset({
        expandP: 1,
        morphQ,
        panelWidth: PANEL_WIDTH,
        wide: true,
      })
      const pose = getQueueFavoritesLocalPose(1, flight, geometry, false, queueFlight, 0, true)

      expect(pose.opacity).toBe(base.opacity)
      expect(pose.translateX).toBeCloseTo(base.translateX - (PANEL_WIDTH / 2) * morphQ, 10)
      expect(pose.translateY).toBe(0)
    }
  })

  test('never flies the wide favorites to the compact queue row slot', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const compact = getQueueCompactSlots(geometry).favorites
    const fullRect = getFullscreenFavoritesRect({
      fontScale: 1,
      fullScreenHeight: 800,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      screenWidth: 400,
      wideBottomInset: 20,
    })
    const queueFlight = getQueueFlightOffset({
      expandP: 1,
      morphQ: 1,
      panelWidth: PANEL_WIDTH,
      wide: true,
    })
    const pose = getQueueFavoritesLocalPose(1, flight, geometry, false, queueFlight, 0)

    expect(pose.translateX).not.toBeCloseTo(compact.left - fullRect.left, 6)
    expect(pose.translateY).not.toBeCloseTo(compact.top - fullRect.top, 6)
  })
})

describe('getQueueFavoritesLocalPose — narrow layout (unchanged)', () => {
  test('still blends the favorites into the compact queue row slot', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const compact = getQueueCompactSlots(geometry).favorites
    const fullRect = getFullscreenFavoritesRect({
      fontScale: 1,
      fullScreenHeight: 800,
      insetsLeft: 0,
      insetsRight: 0,
      insetsTop: 0,
      screenWidth: 400,
      wideBottomInset: 20,
    })
    const queueFlight = getQueueFlightOffset({
      expandP: 1,
      morphQ: MORPH_ARTWORK_END,
      panelWidth: PANEL_WIDTH,
    })
    const pose = getQueueFavoritesLocalPose(1, flight, geometry, false, queueFlight, 0)

    expect(pose.opacity).toBe(1)
    expect(pose.translateX).toBeCloseTo(compact.left - fullRect.left, 10)
    expect(pose.translateY).toBeCloseTo(compact.top - fullRect.top, 10)
  })
})

import { makeMutable } from 'react-native-reanimated'
import { getExpandArtworkLocalPose } from '../../lib/expandArtworkLocalPose'
import { MORPH_ARTWORK_END } from '../../lib/getMorphPoses'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getExpandArtworkFlightFromChannels } from './getExpandArtworkFlightFromChannels'
import { getQueueCoverLocalPose } from './queueCoverPose'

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

describe('getQueueCoverLocalPose — wide fullscreen layout', () => {
  test('keeps the fullscreen cover pose and shifts it with the queue panel', () => {
    const geometry = makeGeometry()
    const flight = getExpandArtworkFlightFromChannels(geometry)
    const base = getExpandArtworkLocalPose(1, flight, geometry)

    for (const morphQ of [0, 1, 2]) {
      const queueFlight = getQueueFlightOffset({
        expandP: 1,
        morphQ,
        panelWidth: PANEL_WIDTH,
        wide: true,
      })
      const pose = getQueueCoverLocalPose(1, flight, geometry, false, 0, queueFlight)

      expect(pose.scaleX).toBe(base.scaleX)
      expect(pose.scaleY).toBe(base.scaleY)
      expect(pose.borderRadius).toBe(base.radius)
      expect(pose.translateX).toBeCloseTo(base.translateX - (PANEL_WIDTH / 2) * morphQ, 10)
      expect(pose.translateY).toBe(base.translateY)
    }
  })

  test('never shrinks the wide cover toward the compact queue slot', () => {
    const geometry = makeGeometry()
    const flight = getExpandArtworkFlightFromChannels(geometry)
    const compact = getQueueCompactSlots(geometry).cover
    const queueFlight = getQueueFlightOffset({
      expandP: 1,
      morphQ: 1,
      panelWidth: PANEL_WIDTH,
      wide: true,
    })
    const pose = getQueueCoverLocalPose(1, flight, geometry, false, 0, queueFlight)

    expect(pose.scaleX).not.toBeCloseTo(compact.size / flight.fullSize, 6)
    expect(pose.translateX).not.toBeCloseTo(compact.left + compact.size / 2 - flight.endCenterX, 6)
  })
})

describe('getQueueCoverLocalPose — narrow layout (unchanged)', () => {
  test('still flies to the compact queue cover slot over the artwork window', () => {
    const geometry = makeGeometry()
    const flight = getExpandArtworkFlightFromChannels(geometry)
    const base = getExpandArtworkLocalPose(1, flight, geometry)
    const compact = getQueueCompactSlots(geometry).cover
    const queueFlight = getQueueFlightOffset({
      expandP: 1,
      morphQ: MORPH_ARTWORK_END,
      panelWidth: PANEL_WIDTH,
    })
    const pose = getQueueCoverLocalPose(1, flight, geometry, false, 0, queueFlight)

    expect(pose.scaleX).toBeCloseTo(compact.size / flight.fullSize, 10)
    expect(pose.translateX).toBeCloseTo(compact.left + compact.size / 2 - flight.endCenterX, 10)
    expect(pose.translateY).toBeCloseTo(compact.top + compact.size / 2 - flight.endCenterY, 10)
    expect(pose.translateX).not.toBeCloseTo(base.translateX, 6)
  })
})

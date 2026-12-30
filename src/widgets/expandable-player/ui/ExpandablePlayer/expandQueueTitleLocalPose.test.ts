import { makeMutable } from 'react-native-reanimated'
import { MORPH_ARTWORK_END } from '../../lib/getMorphPoses'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getLocalQueueTitlePose } from './expandQueueTitleLocalPose'
import { getLocalExpandTitlePose } from './expandTitleLocalPose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'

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

describe('getLocalQueueTitlePose — wide fullscreen layout', () => {
  test('keeps the fullscreen title pose and shifts it with the queue panel', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const base = getLocalExpandTitlePose(1, flight, geometry)

    for (const morphQ of [0, 1, 2]) {
      const queueFlight = getQueueFlightOffset({
        expandP: 1,
        morphQ,
        panelWidth: PANEL_WIDTH,
        wide: true,
      })
      const pose = getLocalQueueTitlePose(1, flight, geometry, false, queueFlight, 0)

      expect(pose.clipScaleX).toBe(base.clipScaleX)
      expect(pose.clipScaleY).toBe(base.clipScaleY)
      expect(pose.contentScaleX).toBe(base.contentScaleX)
      expect(pose.contentScaleY).toBe(base.contentScaleY)
      expect(pose.translateX).toBeCloseTo(base.translateX - (PANEL_WIDTH / 2) * morphQ, 10)
      expect(pose.translateY).toBe(base.translateY)
    }
  })

  test('never morphs the wide title into the compact queue row slot', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const compact = getQueueCompactSlots(geometry).title
    const queueFlight = getQueueFlightOffset({
      expandP: 1,
      morphQ: 1,
      panelWidth: PANEL_WIDTH,
      wide: true,
    })
    const pose = getLocalQueueTitlePose(1, flight, geometry, false, queueFlight, 0)

    expect(pose.clipScaleX).not.toBeCloseTo(compact.width / flight.fullRect.width, 6)
    expect(pose.translateX).not.toBeCloseTo(compact.left - flight.fullRect.left, 6)
  })
})

describe('getLocalQueueTitlePose — narrow layout (unchanged)', () => {
  test('still morphs the title into the compact queue row slot', () => {
    const geometry = makeGeometry()
    const flight = getExpandTitleFlightFromChannels(geometry)
    const compact = getQueueCompactSlots(geometry).title
    const queueFlight = getQueueFlightOffset({
      expandP: 1,
      morphQ: MORPH_ARTWORK_END,
      panelWidth: PANEL_WIDTH,
    })
    const pose = getLocalQueueTitlePose(1, flight, geometry, false, queueFlight, 0)

    expect(pose.clipScaleX).toBeCloseTo(compact.width / flight.fullRect.width, 10)
    expect(pose.translateX).toBeCloseTo(compact.left - flight.fullRect.left, 10)
    expect(pose.translateY).toBeCloseTo(compact.top - flight.fullRect.top, 10)
  })
})

import { makeMutable } from 'react-native-reanimated'
import { type ExpandFlightGeometry } from '../../model/expandFlightContext'
import { getExpandTitlePose } from './expandTitlePose'
import { getExpandTitleScreenRect } from './expandTitleScreenRect'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'

const makeGeometry = (overrides: Partial<ExpandFlightGeometry> = {}): ExpandFlightGeometry => ({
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
  ...overrides,
})

const geometry = makeGeometry()
const flight = getExpandTitleFlightFromChannels(geometry)

const expectedRect = (p: number) => {
  const pose = getExpandTitlePose(p, flight)
  const left = flight.containerLeft * (1 - p) + flight.fullRect.left + pose.translateX
  const top = flight.containerTop * (1 - p) + flight.fullRect.top + pose.translateY

  return {
    bottom: top + flight.fullRect.height * pose.clipScaleY,
    left,
    right: left + flight.fullRect.width * pose.clipScaleX,
    top,
  }
}

describe('getExpandTitleScreenRect', () => {
  test('rests on the mini slot at p = 0 and lands on the fullscreen slot at p = 1', () => {
    const rest = getExpandTitleScreenRect(0, flight)
    const full = getExpandTitleScreenRect(1, flight)

    expect(rest.left).toBeCloseTo(flight.miniRect.left, 9)
    expect(rest.right).toBeCloseTo(flight.miniRect.left + flight.miniRect.width, 9)
    expect(rest.top).toBeCloseTo(flight.miniRect.top, 9)
    expect(full.left).toBeCloseTo(flight.fullRect.left, 9)
    expect(full.right).toBeCloseTo(flight.fullRect.left + flight.fullRect.width, 9)
    expect(full.top).toBeCloseTo(flight.fullRect.top, 9)
  })

  test('tracks the title pose rect through the flight and clamps out-of-range progress', () => {
    for (const p of [0.1, 0.5, 0.9, 0.95, 1]) {
      const rect = getExpandTitleScreenRect(p, flight)
      const expected = expectedRect(p)

      expect(rect.left).toBeCloseTo(expected.left, 9)
      expect(rect.right).toBeCloseTo(expected.right, 9)
      expect(rect.top).toBeCloseTo(expected.top, 9)
      expect(rect.bottom).toBeCloseTo(expected.bottom, 9)
    }

    expect(getExpandTitleScreenRect(1.4, flight)).toEqual(getExpandTitleScreenRect(1, flight))
  })
})

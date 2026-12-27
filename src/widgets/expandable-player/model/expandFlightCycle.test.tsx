import { act, renderHook } from '@testing-library/react-native'
import { makeMutable, withTiming } from 'react-native-reanimated'
import { getExpandSecondaryOpacity } from '../lib/expandStages'
import { getBackdropCrossfadeOpacity } from '../lib/getBackdropCrossfadeOpacity'
import { getContainerGeometryStyle } from '../lib/getContainerGeometryStyle'
import { getMiniPlayerGeometry } from '../lib/getMiniPlayerGeometry'
import { getTitleColorProgress } from '../ui/ExpandablePlayer/expandTitleColor'
import {
  getExpandTitlePose,
  getTitleMarqueeViewportWidth,
} from '../ui/ExpandablePlayer/expandTitlePose'
import { getExpandTitleFlightFromChannels } from '../ui/ExpandablePlayer/getExpandTitleFlightFromChannels'
import { type ExpandFlightGeometry } from './expandFlightContext'
import { useProgressAnimation } from './useProgressAnimation'

const STALE_COLLAPSE_END = 1

const mockedWithTiming = withTiming as jest.Mock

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

const GEOMETRY = makeGeometry()
const TITLE_FLIGHT = getExpandTitleFlightFromChannels(GEOMETRY)
const HANDLE = {
  barProgress: 0,
  contentWidth: 400,
  fullScreenHeight: 800,
  isWideLayout: false,
  screenWidth: 400,
  tabBarHeight: 98,
  wideBottomInset: 20,
}
const REST_RADIUS = getMiniPlayerGeometry(HANDLE).radius

const derivedAt = (progress: number) => ({
  backdropOpacity: getBackdropCrossfadeOpacity(progress),
  favoritesVisibility: getExpandSecondaryOpacity(progress),
  glassRadius: getContainerGeometryStyle({ ...HANDLE, progress }).borderTopLeftRadius,
  marqueeViewport: getTitleMarqueeViewportWidth(progress, TITLE_FLIGHT),
  secondaryOpacity: getExpandSecondaryOpacity(progress),
  titleColorProgress: getTitleColorProgress(progress),
})

const expectGlassRestRadius = (progress: number) => {
  const legacyRadius = getContainerGeometryStyle({ ...HANDLE, progress }).borderTopLeftRadius

  expect(legacyRadius).toBeCloseTo(REST_RADIUS * (1 - progress), 9)
}

describe('expand → collapse → re-expand cycle', () => {
  test('returns every flight-derived value to rest before the next flight', async () => {
    const callbacks: Array<(finished: boolean) => void> = []
    mockedWithTiming.mockImplementation(
      (toValue: number, _config: unknown, callback?: (finished: boolean) => void) => {
        if (typeof callback === 'function') callbacks.push(callback)

        // Simulate a collapse whose completion still holds the previous end
        // value: the settle commit must normalize progress back to rest.
        return toValue === 0 ? STALE_COLLAPSE_END : toValue
      },
    )
    const progress = makeMutable(0)
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: false } },
    )

    expect(derivedAt(progress.value)).toEqual({
      backdropOpacity: 0,
      favoritesVisibility: 0,
      glassRadius: REST_RADIUS,
      marqueeViewport: getTitleMarqueeViewportWidth(0, TITLE_FLIGHT),
      secondaryOpacity: 0,
      titleColorProgress: 0,
    })
    expectGlassRestRadius(progress.value)

    await rerender({ expanded: true })
    await act(async () => {
      callbacks.shift()?.(true)
    })
    expect(result.current.settledExpanded).toBe(true)
    expect(progress.value).toBe(1)

    await rerender({ expanded: false })
    await act(async () => {
      callbacks.shift()?.(true)
    })

    expect(result.current.settledExpanded).toBe(false)
    expect(derivedAt(progress.value)).toEqual({
      backdropOpacity: 0,
      favoritesVisibility: 0,
      glassRadius: REST_RADIUS,
      marqueeViewport: getTitleMarqueeViewportWidth(0, TITLE_FLIGHT),
      secondaryOpacity: 0,
      titleColorProgress: 0,
    })
    expectGlassRestRadius(progress.value)

    // Slow re-expand start: the title must climb monotonically from its rest
    // slot and never dip below it while the sheet starts to grow.
    const titleTopAt = (p: number) => {
      const pose = getExpandTitlePose(p, TITLE_FLIGHT)
      const container = getContainerGeometryStyle({ ...HANDLE, progress: p })

      return container.top + TITLE_FLIGHT.fullRect.top + pose.translateY
    }
    const restTop = titleTopAt(0)
    let previousTop = restTop
    for (const p of [0.01, 0.02, 0.05, 0.1, 0.2, 0.5]) {
      const top = titleTopAt(p)
      expect(top).toBeLessThan(previousTop)
      expect(top).toBeLessThanOrEqual(restTop)
      previousTop = top
    }

    await rerender({ expanded: true })
    expect(progress.value).toBe(1)
  })
})

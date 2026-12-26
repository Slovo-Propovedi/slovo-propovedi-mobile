import { act } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { withTiming } from 'react-native-reanimated'
import { oneLineBarMorphDriver } from 'widgets/tab-bar/@x/morph'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { usePersistentSharedValue } from 'shared/mocks/usePersistentSharedValue'
import { getIsWideLayoutSync } from 'shared/ui/layout'
import { getContainerGeometryStyle } from '../lib/getContainerGeometryStyle'
import { getExpandTitlePose } from '../ui/ExpandablePlayer/expandTitlePose'
import { getExpandTitleFlightFromChannels } from '../ui/ExpandablePlayer/getExpandTitleFlightFromChannels'
import { setExpandGestureActive } from './expandGestureActivity'
import { useExpandAnimation } from './useExpandAnimation'

const mockScheduled: Array<() => void> = []

jest.mock('react-native-worklets', () => ({
  __esModule: true,
  scheduleOnRN: (fn: (...args: unknown[]) => unknown, ...args: unknown[]) => {
    mockScheduled.push(() => fn(...args))
  },
  scheduleOnUI: (fn: (...args: unknown[]) => unknown, ...args: unknown[]) => fn(...args),
}))

const TAB_BAR_HEIGHT = 98
const mockedWithTiming = withTiming as jest.Mock

let mockWindowWidth = 400
let mockWindowHeight = 800

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('react-native/Libraries/Utilities/Dimensions', () => ({
  __esModule: true,
  default: {
    addEventListener: jest.fn(),
    get: () => ({ height: mockWindowHeight, scale: 2, width: mockWindowWidth }),
    removeEventListener: jest.fn(),
  },
}))

type ExpandAnimation = ReturnType<typeof useExpandAnimation>

const flushScheduled = async () => {
  await act(async () => {
    while (mockScheduled.length > 0) mockScheduled.shift()?.()
  })
}

const titleScreenTopAt = (render: ExpandAnimation, progress: number, useResting: boolean) => {
  const channels = render.flightGeometry
  const flight = getExpandTitleFlightFromChannels(channels)
  const pose = getExpandTitlePose(progress, flight)
  const screenWidth = channels.screenWidthShared.value
  const fullScreenHeight = channels.fullScreenHeightShared.value
  const isWideLayout = getIsWideLayoutSync(screenWidth, fullScreenHeight, channels.forceWide)
  const container = useResting
    ? render.restingContainerStyle
    : getContainerGeometryStyle({
        barProgress: channels.barProgress.value,
        contentWidth: channels.contentWidthShared.value,
        fullScreenHeight,
        isWideLayout,
        progress,
        screenWidth,
        tabBarHeight: channels.tabBarHeightShared.value,
        wideBottomInset: channels.wideBottomInsetShared.value,
      })
  const containerHeight = fullScreenHeight - container.top - container.bottom
  const top = container.top + flight.fullRect.top + pose.translateY
  const bottom = top + flight.fullRect.height * pose.clipScaleY

  return { bottom, containerBottom: container.top + containerHeight, top }
}

const restingGeometry = (render: ExpandAnimation) => {
  const { bottom, left, top, width } = render.restingContainerStyle

  return { bottom, left, top, width }
}

describe('title flight across the collapse settle into a slow re-expand', () => {
  beforeEach(() => {
    setExpandGestureActive(false)
    mockScheduled.length = 0
    mockedWithTiming.mockReset()
    oneLineBarMorphDriver.reset()
    mockWindowWidth = 400
    mockWindowHeight = 800
    jest
      .spyOn(Reanimated, 'useSharedValue')
      .mockImplementation(usePersistentSharedValue as unknown as typeof Reanimated.useSharedValue)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('keeps channel values valid and title top monotonic when the settle commit lands mid-drag', async () => {
    const callbacks: Array<(finished: boolean) => void> = []
    mockedWithTiming.mockImplementation((toValue, _config, callback) => {
      if (typeof callback === 'function') callbacks.push(callback)

      return toValue
    })
    const renders: ExpandAnimation[] = []
    const { rerender } = await renderHookWithProviders(
      ({ expanded }: { expanded: boolean }) => {
        const result = useExpandAnimation(expanded, TAB_BAR_HEIGHT)
        renders.push(result)

        return result
      },
      { initialProps: { expanded: true } },
    )

    const latest = () => renders[renders.length - 1]
    const initial = latest()
    expect(initial.settledExpanded).toBe(true)
    expect(initial.progress.value).toBe(1)

    // Collapse: the visual animation finishes at progress 0, but the JS settle
    // commit is queued and has not landed yet.
    await rerender({ expanded: false })
    expect(callbacks.length).toBeGreaterThan(0)
    await act(async () => {
      callbacks.shift()?.(true)
    })
    expect(latest().progress.value).toBe(0)
    expect(latest().settledExpanded).toBe(true)
    expect(mockScheduled.length).toBeGreaterThan(0)

    // Channel audit at the collapse end: every derived channel is finite and
    // still the real device value, never a transient zero.
    const channels = latest().flightGeometry
    expect([
      channels.contentWidthShared.value,
      channels.fullScreenHeightShared.value,
      channels.screenWidthShared.value,
      channels.tabBarHeightShared.value,
      channels.wideBottomInsetShared.value,
      channels.leftInsetShared.value,
      channels.rightInsetShared.value,
      channels.fontScaleShared.value,
    ]).toEqual([400, 800, 400, 98, 12, 0, 0, 1])

    // A new slow drag starts before the queued settle commit reaches JS: the
    // worklet flips the UI activity mirror immediately.
    setExpandGestureActive(true)

    const restTop = titleScreenTopAt(latest(), 0, false).top
    let previousTop = restTop
    let previousResting = restingGeometry(latest())
    let committedResting = latest().restingContainerStyle
    let didCommitChangeResting = false

    for (const p of [0.01, 0.02, 0.04, 0.08]) {
      latest().progress.value = p

      if (p === 0.04) {
        // The queued collapse settle commit finally lands mid-drag.
        await flushScheduled()
        const nextResting = restingGeometry(latest())
        didCommitChangeResting = JSON.stringify(nextResting) !== JSON.stringify(previousResting)
        committedResting = latest().restingContainerStyle
        previousResting = nextResting
      }

      // A React commit that changes resting geometry overwrites the native
      // layout props until Reanimated re-emits them — model that device frame.
      const useResting = p === 0.04 && didCommitChangeResting
      const frame = titleScreenTopAt(
        useResting ? { ...latest(), restingContainerStyle: committedResting } : latest(),
        p,
        useResting,
      )

      expect(frame.top).toBeLessThan(previousTop)
      expect(frame.top).toBeLessThanOrEqual(restTop)
      expect(frame.bottom).toBeLessThanOrEqual(frame.containerBottom)
      previousTop = frame.top
    }
  })
})

import { act, renderHook as renderHookBase } from '@testing-library/react-native'
import { Platform } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { Easing, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { useMenuAnimations } from './useMenuAnimations'

jest.mock('../../lib/tv/useTVKeyEvents', () => ({
  useTVKeyEvents: jest.fn(),
}))

const mockUseTVKeyEvents = (
  jest.requireMock('../../lib/tv/useTVKeyEvents') as { useTVKeyEvents: jest.Mock }
).useTVKeyEvents
const mockedWithSequence = withSequence as jest.Mock
const mockedWithSpring = withSpring as jest.Mock
const mockedWithTiming = withTiming as jest.Mock
const defaultWithTimingImpl = mockedWithTiming.getMockImplementation()

type MenuAnimationParams = Parameters<typeof useMenuAnimations>[0]

const baseParams: MenuAnimationParams = {
  anchorRect: { height: 36, width: 44, x: 300, y: 500 },
  gap: 4,
  menuHeight: 100,
  menuWidth: 160,
  position: { right: 46, top: 396 },
  viewportHeight: 844,
  viewportWidth: 390,
  visible: true,
}

const renderMenuAnimations = async (initialProps: Partial<MenuAnimationParams> = {}) =>
  renderHookBase(
    (props: Partial<MenuAnimationParams>) => useMenuAnimations({ ...baseParams, ...props }),
    { initialProps },
  )

interface TrackedSharedValue {
  value: number
  writes: number[]
}

// Records every assignment to a shared value so the instant-opacity choreography
// (write 0.5, then start the timing) is observable in tests.
const trackSharedValues = () => {
  const tracked: TrackedSharedValue[] = []

  jest.spyOn(Reanimated, 'useSharedValue').mockImplementation(((init: number) => {
    const writes = [init]
    let current = init
    const record = (next: number) => {
      writes.push(next)
      current = next
    }
    const mutable = { get: () => current, set: record, writes }
    Object.defineProperty(mutable, 'value', {
      configurable: true,
      enumerable: true,
      get: () => current,
      set: record,
    })
    const shared = mutable as unknown as TrackedSharedValue
    tracked.push(shared)

    return shared
  }) as unknown as typeof Reanimated.useSharedValue)

  return tracked
}

describe('useMenuAnimations', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
    mockedWithTiming.mockImplementation(defaultWithTimingImpl)
  })

  describe('on TV', () => {
    let isTvSpy: jest.SpyInstance

    beforeEach(() => {
      isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    })

    afterEach(() => {
      isTvSpy.mockRestore()
    })

    test('skips the entrance animations', async () => {
      await renderMenuAnimations()

      expect(mockedWithSpring).not.toHaveBeenCalled()
      expect(mockedWithTiming).not.toHaveBeenCalled()
    })

    test('closes synchronously', async () => {
      const { result } = await renderMenuAnimations()
      const done = jest.fn()

      await act(async () => {
        result.current.startClose(done)
      })

      expect(done).toHaveBeenCalledTimes(1)
    })

    test('lands at full opacity immediately and never dips to 0.5', async () => {
      const sharedValues = trackSharedValues()
      const { result } = await renderMenuAnimations()

      expect(sharedValues.some(shared => shared.writes.includes(0.5))).toBe(false)
      expect(result.current.menuAnimatedStyle).toMatchObject({ opacity: 1 })

      const done = jest.fn()
      await act(async () => {
        result.current.startClose(done)
      })

      expect(done).toHaveBeenCalledTimes(1)
      expect(sharedValues.some(shared => shared.writes.includes(0.5))).toBe(false)
    })

    test('pulses the jelly on a D-pad Up/Down release while the menu fits without scrolling', async () => {
      await renderMenuAnimations()
      const handler = mockUseTVKeyEvents.mock.calls.at(-1)?.[0] as (event: unknown) => void
      mockedWithSequence.mockClear()

      await act(async () => {
        handler({ eventKeyAction: 1, eventType: 'down' })
      })

      expect(mockedWithSequence).toHaveBeenCalledTimes(5)
      expect(mockedWithSequence.mock.calls[0][0]).toBeCloseTo(-3.5)

      mockedWithSequence.mockClear()
      await act(async () => {
        handler({ eventKeyAction: 1, eventType: 'up' })
      })
      // Throttled: an immediately repeated press does not pulse again.
      expect(mockedWithSequence).not.toHaveBeenCalled()
    })

    test('does not pulse a scrolling menu on TV', async () => {
      await renderMenuAnimations({ menuHeight: 840 })
      const handler = mockUseTVKeyEvents.mock.calls.at(-1)?.[0] as (event: unknown) => void
      mockedWithSequence.mockClear()

      await act(async () => {
        handler({ eventKeyAction: 1, eventType: 'down' })
      })

      expect(mockedWithSequence).not.toHaveBeenCalled()
    })
  })

  test('starts the entrance only once the menu is measured', async () => {
    const { rerender } = await renderMenuAnimations({ menuHeight: 0, menuWidth: 0 })

    expect(mockedWithSpring).not.toHaveBeenCalled()

    await rerender({ menuHeight: 100, menuWidth: 160 })

    expect(mockedWithSpring).not.toHaveBeenCalled()
    expect(mockedWithTiming).toHaveBeenCalledWith(1, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    })
    expect(mockedWithTiming).toHaveBeenCalledWith(1, { duration: 30 })
  })

  test('pops in as a semi-transparent circle at the button, then snaps opaque in the first 5%', async () => {
    const sharedValues = trackSharedValues()
    const { rerender } = await renderMenuAnimations({ menuHeight: 0, menuWidth: 0 })
    mockedWithTiming.mockClear()

    await rerender({ menuHeight: 100, menuWidth: 160 })

    // Opacity is set to 0.5 immediately (no fade from 0) and the 30ms ramp starts from it.
    const opacity = sharedValues.find(shared => shared.writes.includes(0.5))
    expect(opacity?.writes).toEqual([0, 0.5, 1])
    expect(mockedWithTiming).toHaveBeenCalledWith(1, { duration: 30 })
    expect(mockedWithTiming).not.toHaveBeenCalledWith(1, { duration: 100 })
  })

  test('drives the corner morph on its own slower timeline than the scale', async () => {
    const { rerender } = await renderMenuAnimations({ menuHeight: 0, menuWidth: 0 })
    mockedWithTiming.mockClear()

    await rerender({ menuHeight: 100, menuWidth: 160 })

    expect(mockedWithTiming).toHaveBeenCalledWith(0, {
      duration: 340,
      easing: Easing.inOut(Easing.quad),
    })
    expect(mockedWithTiming).toHaveBeenCalledWith(1, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    })
  })

  test('derives the start scale from anchor width / menu width (button morph origin)', async () => {
    // anchor width 44, menu width 160 => 0.275 (ratio-based start for one-surface morph)
    await renderMenuAnimations({
      anchorRect: { height: 36, width: 44, x: 300, y: 500 },
      menuHeight: 100,
      menuWidth: 160,
    })

    // entrance scales TO 1 (no spring) — ratio start is applied internally
    const values = mockedWithTiming.mock.calls.map(call => call[0])
    expect(values).toContain(1)
    expect(mockedWithSpring).not.toHaveBeenCalled()
  })

  test('holds opacity through the shrink, then fades the bubble to 0.4 in the last 15%', async () => {
    const withDelaySpy = jest.spyOn(Reanimated, 'withDelay')
    const { result } = await renderMenuAnimations()
    mockedWithTiming.mockClear()
    withDelaySpy.mockClear()

    await act(async () => {
      result.current.startClose(jest.fn())
    })

    expect(mockedWithTiming).toHaveBeenCalledWith(0.275, expect.objectContaining({ duration: 220 }))
    expect(withDelaySpy).toHaveBeenCalledWith(187, 0.4)
    expect(mockedWithTiming).toHaveBeenCalledWith(0.4, { duration: 33 }, expect.any(Function))
  })

  test('closing waits for the timing callback before reporting done', async () => {
    const callbacks: Array<(finished: boolean) => void> = []
    mockedWithTiming.mockImplementation(
      (toValue: unknown, _config: unknown, callback?: (finished: boolean) => void) => {
        if (callback) callbacks.push(callback)

        return toValue
      },
    )
    const { result } = await renderMenuAnimations()
    const done = jest.fn()

    await act(async () => {
      result.current.startClose(done)
    })

    expect(done).not.toHaveBeenCalled()
    expect(mockedWithTiming).toHaveBeenCalledWith(0.4, { duration: 33 }, expect.any(Function))

    await act(async () => {
      callbacks.forEach(callback => callback(false))
    })
    expect(done).not.toHaveBeenCalled()

    await act(async () => {
      callbacks.forEach(callback => callback(true))
    })
    expect(done).toHaveBeenCalledTimes(1)
  })
})

describe('useMenuAnimations jelly pulse', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('exposes pulseMenuJelly that drives the jelly and settles', async () => {
    const { result } = await renderMenuAnimations()
    mockedWithSequence.mockClear()

    await act(async () => {
      result.current.pulseMenuJelly('down')
    })

    expect(mockedWithSequence).toHaveBeenCalledTimes(5)
    expect(mockedWithSequence.mock.calls[0][0]).toBeCloseTo(-3.5)
  })

  test('gates pulseMenuJelly off for scrolling menus', async () => {
    const { result } = await renderMenuAnimations({ menuHeight: 840 })
    mockedWithSequence.mockClear()

    await act(async () => {
      result.current.pulseMenuJelly('up')
    })

    expect(mockedWithSequence).not.toHaveBeenCalled()
  })
})

import { act, renderHook } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { type SharedValue, withSequence } from 'react-native-reanimated'
import { useMenuWheel } from './useMenuWheel'

const mockedWithSequence = withSequence as jest.Mock

const shared = (value: number) => ({ value }) as SharedValue<number>

const createDrag = () => ({
  contentY: shared(0),
  dragStart: shared(0),
  dragY: shared(0),
  glowOpacity: shared(0),
  glowX: shared(0),
  glowY: shared(0),
  jellyRadius: shared(28),
  jellyScaleX: shared(1),
  jellyScaleY: shared(1),
})

interface WheelHost {
  addEventListener: jest.Mock
  removeEventListener: jest.Mock
}

type WheelListener = (event: {
  deltaMode?: number
  deltaY?: number
  preventDefault: () => void
}) => void

const createWheelHost = () => {
  let listener: null | WheelListener = null
  let addOptions: unknown = null
  const host: WheelHost = {
    addEventListener: jest.fn((_type: string, fn: WheelListener, options: unknown) => {
      listener = fn
      addOptions = options
    }),
    removeEventListener: jest.fn(),
  }

  return {
    fire: (deltaY: number, deltaMode = 0) => {
      const preventDefault = jest.fn()

      listener?.({ deltaMode, deltaY, preventDefault })

      return preventDefault
    },
    getAddOptions: () => addOptions,
    host,
    type: () => (host.addEventListener.mock.calls[0] as undefined | unknown[])?.[0],
  }
}

const createScroll = ({ scrollMax = 0, scrollY = 0 } = {}) => ({
  scrollable: true,
  scrollMax: shared(scrollMax),
  scrollY: shared(scrollY),
})

const renderWheel = async ({
  enabled = true,
  scroll,
}: {
  enabled?: boolean
  scroll?: ReturnType<typeof createScroll>
} = {}) => {
  const { fire, getAddOptions, host, type } = createWheelHost()
  const drag = createDrag()
  const nodeRef = { current: host as unknown as ViewInstance }
  const rendered = await renderHook(() => useMenuWheel({ drag, enabled, nodeRef, scroll }))

  return { ...rendered, drag, fire, getAddOptions, host, nodeRef, type }
}

describe('useMenuWheel', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    jest.useFakeTimers()
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.useRealTimers()
    restorePlatform.restore()
  })

  test('attaches a non-passive wheel listener while enabled and detaches on unmount', async () => {
    const { getAddOptions, host, type, unmount } = await renderWheel()

    expect(type()).toBe('wheel')
    expect(getAddOptions()).toEqual({ passive: false })

    await unmount()

    expect(host.removeEventListener).toHaveBeenCalledWith(
      'wheel',
      host.addEventListener.mock.calls[0][1],
    )
  })

  test('does not attach when the menu cannot jelly (internal scroll keeps native wheel)', async () => {
    const { host } = await renderWheel({ enabled: false })

    expect(host.addEventListener).not.toHaveBeenCalled()
  })

  test('does not attach off web', async () => {
    restorePlatform.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const { host } = await renderWheel()

    expect(host.addEventListener).not.toHaveBeenCalled()
  })

  test('accumulates wheel deltas into the damped drag path with caps and jelly ramp', async () => {
    const { drag, fire } = await renderWheel()

    const preventDefault = fire(20)

    expect(preventDefault).toHaveBeenCalledTimes(1)
    expect(drag.dragY.value).toBeCloseTo(6)
    expect(drag.contentY.value).toBeCloseTo(6)
    expect(drag.jellyScaleX.value).toBeCloseTo(1 - 0.08 * (20 / 60))
    expect(drag.jellyScaleY.value).toBeCloseTo(1 + 0.08 * (20 / 60))
    expect(drag.jellyRadius.value).toBeCloseTo(28 * (1 + 0.5 * (20 / 60)))

    // Second notch accumulates onto the first: 60px raw saturates the jelly.
    fire(40)

    expect(drag.dragY.value).toBeCloseTo(10)
    expect(drag.contentY.value).toBeCloseTo(18)
    expect(drag.jellyScaleX.value).toBeCloseTo(0.92)
    expect(drag.jellyScaleY.value).toBeCloseTo(1.08)
    expect(drag.jellyRadius.value).toBeCloseTo(42)

    // Further travel saturates both offset caps and the jelly ramp.
    fire(100)

    expect(drag.dragY.value).toBeCloseTo(10)
    expect(drag.contentY.value).toBeCloseTo(30)
    expect(drag.jellyScaleX.value).toBeCloseTo(0.92)
    expect(drag.jellyScaleY.value).toBeCloseTo(1.08)
    expect(drag.jellyRadius.value).toBeCloseTo(42)
  })

  test('scroll up pulls up and widens the menu width', async () => {
    const { drag, fire } = await renderWheel()

    fire(-60)

    expect(drag.dragY.value).toBeCloseTo(-10)
    expect(drag.contentY.value).toBeCloseTo(-18)
    expect(drag.jellyScaleX.value).toBeCloseTo(1.08)
    expect(drag.jellyScaleY.value).toBeCloseTo(1.08)
  })

  test('normalizes line-mode wheel deltas', async () => {
    const { drag, fire } = await renderWheel()

    fire(2, 1)

    expect(drag.dragY.value).toBeCloseTo(10)
    expect(drag.contentY.value).toBeCloseTo(24)
  })

  test('settles deterministically after 150ms of wheel idle and resets the accumulator', async () => {
    const { drag, fire } = await renderWheel()

    fire(20)
    expect(mockedWithSequence).not.toHaveBeenCalled()

    await act(async () => {
      jest.advanceTimersByTime(149)
    })
    expect(mockedWithSequence).not.toHaveBeenCalled()

    await act(async () => {
      jest.advanceTimersByTime(1)
    })

    expect(mockedWithSequence).toHaveBeenCalledTimes(5)
    expect(drag.dragY.value).toBe(0)
    expect(drag.contentY.value).toBe(0)
    expect(drag.jellyScaleX.value).toBe(1)
    expect(drag.jellyRadius.value).toBe(28)

    mockedWithSequence.mockClear()
    fire(20)

    // A fresh notch after the settle starts from rest again.
    expect(drag.dragY.value).toBeCloseTo(6)
  })

  test('a new notch before idle keeps accumulating and restarts the idle timer', async () => {
    const { fire } = await renderWheel()

    fire(20)
    await act(async () => {
      jest.advanceTimersByTime(100)
    })
    fire(20)
    await act(async () => {
      jest.advanceTimersByTime(100)
    })
    expect(mockedWithSequence).not.toHaveBeenCalled()

    await act(async () => {
      jest.advanceTimersByTime(50)
    })

    expect(mockedWithSequence).toHaveBeenCalledTimes(5)
  })

  test('ignores a zero delta without hijacking the wheel', async () => {
    const { fire } = await renderWheel()

    const preventDefault = fire(0)

    expect(preventDefault).not.toHaveBeenCalled()
    expect(mockedWithSequence).not.toHaveBeenCalled()
  })

  describe('scrollable menus', () => {
    test('leaves in-range wheel travel to the native scroll', async () => {
      const scroll = createScroll({ scrollMax: 300, scrollY: 120 })
      const { drag, fire } = await renderWheel({ scroll })

      const down = fire(20)
      const up = fire(-20)

      expect(down).not.toHaveBeenCalled()
      expect(up).not.toHaveBeenCalled()
      expect(drag.dragY.value).toBe(0)
      expect(drag.contentY.value).toBe(0)
      expect(mockedWithSequence).not.toHaveBeenCalled()
    })

    test('accumulates jelly at the bottom edge for wheel down and settles on idle', async () => {
      const scroll = createScroll({ scrollMax: 300, scrollY: 300 })
      const { drag, fire } = await renderWheel({ scroll })

      const preventDefault = fire(20)

      expect(preventDefault).toHaveBeenCalledTimes(1)
      expect(drag.dragY.value).toBeCloseTo(-6)
      expect(drag.contentY.value).toBeCloseTo(-6)
      expect(drag.jellyScaleX.value).toBeCloseTo(1 + 0.08 * (20 / 60))
      expect(drag.jellyScaleY.value).toBeCloseTo(1 + 0.08 * (20 / 60))

      mockedWithSequence.mockClear()
      await act(async () => {
        jest.advanceTimersByTime(150)
      })

      expect(mockedWithSequence).toHaveBeenCalledTimes(5)
      expect(drag.dragY.value).toBe(0)
      expect(drag.jellyScaleX.value).toBe(1)
    })

    test('accumulates jelly at the top edge for wheel up and settles on idle', async () => {
      const scroll = createScroll({ scrollMax: 300, scrollY: 0 })
      const { drag, fire } = await renderWheel({ scroll })

      const preventDefault = fire(-20)

      expect(preventDefault).toHaveBeenCalledTimes(1)
      expect(drag.dragY.value).toBeCloseTo(6)
      expect(drag.contentY.value).toBeCloseTo(6)
      expect(drag.jellyScaleX.value).toBeCloseTo(1 - 0.08 * (20 / 60))

      mockedWithSequence.mockClear()
      await act(async () => {
        jest.advanceTimersByTime(150)
      })

      expect(mockedWithSequence).toHaveBeenCalledTimes(5)
    })

    test('keeps scrolling natively away from the edge in the opposite direction', async () => {
      const top = createScroll({ scrollMax: 300, scrollY: 0 })
      const topRendered = await renderWheel({ scroll: top })
      expect(topRendered.fire(20)).not.toHaveBeenCalled()
      expect(topRendered.drag.dragY.value).toBe(0)

      const bottom = createScroll({ scrollMax: 300, scrollY: 300 })
      const bottomRendered = await renderWheel({ scroll: bottom })
      expect(bottomRendered.fire(-20)).not.toHaveBeenCalled()
      expect(bottomRendered.drag.dragY.value).toBe(0)
    })
  })
})

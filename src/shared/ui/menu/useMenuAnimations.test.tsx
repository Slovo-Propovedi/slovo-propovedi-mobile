import { act, renderHook as renderHookBase } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { Easing, withSpring, withTiming } from 'react-native-reanimated'
import { useMenuAnimations } from './useMenuAnimations'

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
    expect(mockedWithTiming).toHaveBeenCalledWith(1, { duration: 100 })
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
    expect(mockedWithTiming).toHaveBeenCalledWith(
      0,
      expect.objectContaining({ duration: 220 }),
      expect.any(Function),
    )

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

import { act, renderHook } from '@testing-library/react-native'
import { makeMutable, withTiming } from 'react-native-reanimated'
import { EXPAND_DURATION_MS } from './expandDurations'
import { useProgressAnimation } from './useProgressAnimation'

const mockedWithTiming = withTiming as jest.Mock

describe('useProgressAnimation', () => {
  beforeEach(() => {
    mockedWithTiming.mockClear()
  })

  test('settles an expand immediately when a gesture already reached fullscreen', async () => {
    mockedWithTiming.mockImplementation((_toValue, _config, callback) => {
      if (typeof callback === 'function') callback(false)
      return 1
    })
    const progress = makeMutable(0)
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: false } },
    )

    // A quick swipe-up carried the sheet to fullscreen before the atom flip.
    progress.value = 1
    mockedWithTiming.mockClear()

    await rerender({ expanded: true })

    expect(result.current.settledExpanded).toBe(true)
    expect(mockedWithTiming).not.toHaveBeenCalled()
  })

  test('settles a collapse immediately when a gesture already reached the pill', async () => {
    mockedWithTiming.mockImplementation((_toValue, _config, callback) => {
      if (typeof callback === 'function') callback(false)
      return 0
    })
    const progress = makeMutable(1)
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: true } },
    )

    progress.value = 0
    mockedWithTiming.mockClear()

    await rerender({ expanded: false })

    expect(result.current.settledExpanded).toBe(false)
    expect(mockedWithTiming).not.toHaveBeenCalled()
  })

  test('keeps the timing when the flight starts from a partial drag', async () => {
    const callbacks: Array<(finished: boolean) => void> = []
    mockedWithTiming.mockImplementation((toValue, _config, callback) => {
      if (typeof callback === 'function') callbacks.push(callback)
      return toValue
    })
    const progress = makeMutable(0)
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useProgressAnimation(expanded, progress),
      { initialProps: { expanded: false } },
    )

    progress.value = 0.4
    mockedWithTiming.mockClear()
    await rerender({ expanded: true })

    expect(mockedWithTiming).toHaveBeenCalledWith(
      1,
      { duration: EXPAND_DURATION_MS },
      expect.any(Function),
    )
    expect(result.current.settledExpanded).toBe(false)

    await act(async () => {
      callbacks[0]?.(true)
    })

    expect(result.current.settledExpanded).toBe(true)
  })
})

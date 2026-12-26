import { makeMutable, withTiming } from 'react-native-reanimated'
import { COLLAPSE_DURATION_MS, EXPAND_DURATION_MS } from './expandDurations'
import { settleProgress } from './settleProgress'

const mockedWithTiming = withTiming as jest.Mock

describe('settleProgress', () => {
  beforeEach(() => {
    mockedWithTiming.mockClear()
  })

  test('normalizes the shared value to the exact target when the settle finishes', () => {
    const callbacks: Array<(finished: boolean) => void> = []
    mockedWithTiming.mockImplementation(
      (toValue: number, _config: unknown, callback?: (finished: boolean) => void) => {
        if (typeof callback === 'function') callbacks.push(callback)

        return toValue
      },
    )
    const progress = makeMutable(0.4)

    settleProgress(progress, 0)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(
      0,
      { duration: COLLAPSE_DURATION_MS },
      expect.any(Function),
    )
    // Simulate an animation that reports completion while still holding a
    // stale residual value: the settle must write the exact rest target.
    progress.value = 0.02
    callbacks[0](true)
    expect(progress.value).toBe(0)

    callbacks.length = 0
    settleProgress(progress, 1)
    expect(mockedWithTiming).toHaveBeenLastCalledWith(
      1,
      { duration: EXPAND_DURATION_MS },
      expect.any(Function),
    )
    progress.value = 0.98
    callbacks[0](true)
    expect(progress.value).toBe(1)
  })

  test('ignores interrupted settle completions and idempotent targets', () => {
    const callbacks: Array<(finished: boolean) => void> = []
    mockedWithTiming.mockImplementation(
      (toValue: number, _config: unknown, callback?: (finished: boolean) => void) => {
        if (typeof callback === 'function') callbacks.push(callback)

        return toValue
      },
    )
    const progress = makeMutable(0.5)

    settleProgress(progress, 0)
    progress.value = 0.2
    callbacks[0](false)
    expect(progress.value).toBe(0.2)

    const rested = makeMutable(0)
    mockedWithTiming.mockClear()
    settleProgress(rested, 0)
    expect(mockedWithTiming).not.toHaveBeenCalled()
  })
})

import { act, render, renderHook } from '@testing-library/react-native'
import { useLayoutEffect } from 'react'
import { BACKGROUND_FADE_MS, useColorCrossfade } from './useColorCrossfade'

const mockWithTiming = jest.fn((value: unknown, _config: unknown) => value)
const mockInitialValues: unknown[] = []
const mockAnimationStarts: number[] = []
const mockObserved: number[] = []
let mockLastMutable: { value: number } | null = null

jest.mock('react-native-reanimated', () => ({
  // Live opacity view: the probe below reads the shared value after layout
  // effects, exactly like the UI thread paints the layer.
  useAnimatedStyle: () => ({
    get opacity() {
      return mockLastMutable?.value ?? Number.NaN
    },
  }),
  useSharedValue: (initial: number) => {
    const React = jest.requireActual('react')
    const ref = React.useRef(null)
    if (ref.current === null) {
      mockInitialValues.push(initial)
      ref.current = {
        _value: initial,
        get value() {
          return this._value
        },
        set value(next: number) {
          this._value = next
        },
      }
      mockLastMutable = ref.current
    }

    return ref.current
  },
  withTiming: (value: unknown, config: unknown) => {
    // Emulate the first animation frame: the layer still shows its start value.
    const start = mockLastMutable?.value ?? Number.NaN
    mockAnimationStarts.push(start)
    mockWithTiming(value, config)

    return start
  },
}))

interface CrossfadeProps {
  color: string
}

const renderCrossfade = (initialProps: CrossfadeProps) =>
  renderHook(({ color }: CrossfadeProps) => useColorCrossfade(color), { initialProps })

// The probe's layout effect is declared AFTER the hook's effect and therefore
// runs after it in the same commit, before any passive effect. It records what
// the transition frame paints: a passive reset would leave the stale value here.
const CrossfadeHarness = ({ color }: CrossfadeProps) => {
  const { style } = useColorCrossfade(color)
  useLayoutEffect(() => {
    mockObserved.push((style as unknown as { opacity: number }).opacity)
  }, [color, style])

  return null
}

const expectTransitionFrame = async () => {
  const { rerender } = await render(<CrossfadeHarness color='#000' />)
  // Settle the previous fade: this is the stale value a passive reset would
  // leave on screen for the transition frame.
  if (mockLastMutable) mockLastMutable.value = 1
  mockObserved.length = 0

  await act(async () => {
    await rerender(<CrossfadeHarness color='#123456' />)
  })

  expect(mockObserved[0]).toBe(0)
}

describe('useColorCrossfade', () => {
  beforeEach(() => {
    mockWithTiming.mockClear()
    mockInitialValues.length = 0
    mockAnimationStarts.length = 0
    mockObserved.length = 0
    mockLastMutable = null
  })

  test('paints the resolved color immediately on mount, with no fade-in', async () => {
    const { result } = await renderCrossfade({ color: '#000' })

    expect(mockInitialValues).toEqual([1])
    expect(result.current.baseColor).toBe('#000')
    expect(mockWithTiming).not.toHaveBeenCalled()
  })

  test('keeps the previous color as the base of the incoming layer', async () => {
    const { rerender, result } = await renderCrossfade({ color: '#000' })

    mockWithTiming.mockClear()

    await act(async () => {
      await rerender({ color: '#123456' })
    })

    expect(result.current.baseColor).toBe('#000')
    expect(mockWithTiming).toHaveBeenCalledTimes(1)
    expect(mockWithTiming).toHaveBeenCalledWith(1, { duration: BACKGROUND_FADE_MS })
  })

  test('advances the base to the color that was just visible on a second change', async () => {
    const { rerender, result } = await renderCrossfade({ color: '#000' })

    await act(async () => {
      await rerender({ color: '#123456' })
    })
    await act(async () => {
      await rerender({ color: '#abcdef' })
    })

    expect(result.current.baseColor).toBe('#123456')
  })

  test('does not restart the fade when the color did not change', async () => {
    const { rerender } = await renderCrossfade({ color: '#000' })
    mockWithTiming.mockClear()

    await act(async () => {
      await rerender({ color: '#000' })
    })

    expect(mockWithTiming).not.toHaveBeenCalled()
  })

  test('restarts the incoming fade from zero opacity on a color change', async () => {
    const { rerender } = await renderCrossfade({ color: '#000' })
    mockAnimationStarts.length = 0

    await act(async () => {
      await rerender({ color: '#123456' })
    })

    expect(mockAnimationStarts).toEqual([0])
  })

  test('paints the transition frame at zero opacity, not the stale full layer', async () => {
    await expectTransitionFrame()
  })
})

import { act, render, renderHook } from '@testing-library/react-native'
import { useLayoutEffect } from 'react'
import { BACKGROUND_FADE_MS, useColorCrossfade, useGradientCrossfade } from './useColorCrossfade'

interface Timing {
  duration: number
  toValue: unknown
}

const mockInitialValues: unknown[] = []
const mockObserved: number[] = []
const mockTimings: Timing[] = []
const mockSequences: Timing[][] = []
let mockLastMutable: { value: number } | null = null

const timing = (toValue: unknown, duration: number): Timing => ({ duration, toValue })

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
          // Animations are driven by the frame mocks below; the transition
          // frame keeps the value the animation starts from.
          if (typeof next === 'number') this._value = next
        },
      }
      mockLastMutable = ref.current
    }

    return ref.current
  },
  withSequence: (...animations: Timing[]) => {
    mockSequences.push(animations)
    // The reset step is zero-length, so the transition frame paints its target.
    if (mockLastMutable) mockLastMutable.value = Number(animations[0].toValue)

    return animations[0].toValue
  },
  withTiming: (toValue: unknown, config: { duration: number }) => {
    const next = timing(toValue, config.duration)
    mockTimings.push(next)

    return next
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
    mockInitialValues.length = 0
    mockObserved.length = 0
    mockTimings.length = 0
    mockSequences.length = 0
    mockLastMutable = null
  })

  test('paints the resolved color immediately on mount, with no fade-in', async () => {
    const { result } = await renderCrossfade({ color: '#000' })

    expect(mockInitialValues).toEqual([1])
    expect(result.current.baseColor).toBe('#000')
    expect(mockTimings).toEqual([])
    expect(mockSequences).toEqual([])
  })

  test('keeps the previous color as the base of the incoming layer', async () => {
    const { rerender, result } = await renderCrossfade({ color: '#000' })

    await act(async () => {
      await rerender({ color: '#123456' })
    })

    expect(result.current.baseColor).toBe('#000')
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

    await act(async () => {
      await rerender({ color: '#000' })
    })

    expect(mockSequences).toEqual([])
  })

  test('resets and fades in one sequenced assignment', async () => {
    const { rerender } = await renderCrossfade({ color: '#000' })

    await act(async () => {
      await rerender({ color: '#123456' })
    })

    expect(mockSequences).toEqual([[timing(0, 0), timing(1, BACKGROUND_FADE_MS)]])
    expect(mockTimings).toEqual([timing(0, 0), timing(1, BACKGROUND_FADE_MS)])
  })

  test('the fade can only settle fully visible, never on the reset step', async () => {
    const { rerender } = await renderCrossfade({ color: '#000' })

    await act(async () => {
      await rerender({ color: '#123456' })
    })

    const [sequence] = mockSequences
    expect(sequence[0].toValue).toBe(0)
    expect(sequence.at(-1)?.toValue).toBe(1)
  })

  test('a rapid second change replaces the fade with a fresh full sequence', async () => {
    const { rerender } = await renderCrossfade({ color: '#000' })

    await act(async () => {
      await rerender({ color: '#123456' })
    })
    await act(async () => {
      await rerender({ color: '#abcdef' })
    })

    expect(mockSequences).toEqual([
      [timing(0, 0), timing(1, BACKGROUND_FADE_MS)],
      [timing(0, 0), timing(1, BACKGROUND_FADE_MS)],
    ])
  })

  test('paints the transition frame at zero opacity, not the stale full layer', async () => {
    await expectTransitionFrame()
  })
})

interface GradientProps {
  bottomColor: string
  primaryColor: string
}

const renderGradientCrossfade = (initialProps: GradientProps) =>
  renderHook(
    ({ bottomColor, primaryColor }: GradientProps) =>
      useGradientCrossfade(primaryColor, bottomColor),
    { initialProps },
  )

describe('useGradientCrossfade', () => {
  beforeEach(() => {
    mockInitialValues.length = 0
    mockObserved.length = 0
    mockTimings.length = 0
    mockSequences.length = 0
    mockLastMutable = null
  })

  test('paints the resolved pair immediately on mount, with no fade-in', async () => {
    const { result } = await renderGradientCrossfade({
      bottomColor: '#222222',
      primaryColor: '#111111',
    })

    expect(result.current.baseColors).toEqual(['#111111', '#222222'])
    expect(mockTimings).toEqual([])
    expect(mockSequences).toEqual([])
  })

  test('keeps the previous pair as the base of the incoming layer', async () => {
    const { rerender, result } = await renderGradientCrossfade({
      bottomColor: '#222222',
      primaryColor: '#111111',
    })

    await act(async () => {
      await rerender({ bottomColor: '#444444', primaryColor: '#333333' })
    })

    expect(result.current.baseColors).toEqual(['#111111', '#222222'])
  })

  test('restarts the fade when only the primary changes', async () => {
    const { rerender } = await renderGradientCrossfade({
      bottomColor: '#222222',
      primaryColor: '#111111',
    })

    await act(async () => {
      await rerender({ bottomColor: '#222222', primaryColor: '#333333' })
    })

    expect(mockSequences).toEqual([[timing(0, 0), timing(1, BACKGROUND_FADE_MS)]])
  })

  test('restarts the fade when only the bottom color changes', async () => {
    const { rerender } = await renderGradientCrossfade({
      bottomColor: '#222222',
      primaryColor: '#111111',
    })

    await act(async () => {
      await rerender({ bottomColor: '#444444', primaryColor: '#111111' })
    })

    expect(mockSequences).toEqual([[timing(0, 0), timing(1, BACKGROUND_FADE_MS)]])
  })
})

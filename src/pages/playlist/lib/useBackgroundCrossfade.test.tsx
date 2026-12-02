import { act, render, renderHook } from '@testing-library/react-native'
import { type ReactElement, useLayoutEffect } from 'react'
import {
  BACKGROUND_FADE_MS,
  useBackgroundCrossfade,
  useBackgroundVeilFade,
} from './useBackgroundCrossfade'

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
  renderHook(({ color }: CrossfadeProps) => useBackgroundCrossfade(color), { initialProps })

const renderVeil = (initialProps: CrossfadeProps) =>
  renderHook(({ color }: CrossfadeProps) => useBackgroundVeilFade(color), { initialProps })

// The probe's layout effect is declared AFTER the hook's effect and therefore
// runs after it in the same commit, before any passive effect. It records what
// the transition frame paints: a passive reset would leave the stale value here.
const CrossfadeHarness = ({ color }: CrossfadeProps) => {
  const style = useBackgroundCrossfade(color) as unknown as { opacity: number }
  useLayoutEffect(() => {
    mockObserved.push(style.opacity)
  }, [color, style])

  return null
}

const VeilHarness = ({ color }: CrossfadeProps) => {
  const style = useBackgroundVeilFade(color) as unknown as { opacity: number }
  useLayoutEffect(() => {
    mockObserved.push(style.opacity)
  }, [color, style])

  return null
}

const expectTransitionFrame = async (
  Harness: (props: CrossfadeProps) => null | ReactElement,
  { ambientOpacity, expectedOpacity }: { ambientOpacity: number; expectedOpacity: number },
) => {
  const { rerender } = await render(<Harness color='#000' />)
  // Settle the previous fade: this is the stale value a passive reset would
  // leave on screen for the transition frame.
  if (mockLastMutable) mockLastMutable.value = ambientOpacity
  mockObserved.length = 0

  await act(async () => {
    await rerender(<Harness color='#123456' />)
  })

  expect(mockObserved).toEqual([expectedOpacity])
}

describe('useBackgroundCrossfade', () => {
  beforeEach(() => {
    mockWithTiming.mockClear()
    mockInitialValues.length = 0
    mockAnimationStarts.length = 0
    mockObserved.length = 0
    mockLastMutable = null
  })

  test('fades the resolved background in over 200ms', async () => {
    await renderCrossfade({ color: '#000' })

    expect(mockInitialValues).toEqual([0])
    expect(mockWithTiming).toHaveBeenCalledWith(1, { duration: BACKGROUND_FADE_MS })
  })

  test('restarts the fade whenever the resolved background changes', async () => {
    const { rerender } = await renderCrossfade({ color: '#000' })

    mockWithTiming.mockClear()

    await act(async () => {
      await rerender({ color: '#123456' })
    })

    expect(mockWithTiming).toHaveBeenCalledTimes(1)
    expect(mockWithTiming).toHaveBeenCalledWith(1, { duration: BACKGROUND_FADE_MS })
  })

  test('restarts the incoming fade from zero opacity on a color change', async () => {
    const { rerender } = await renderCrossfade({ color: '#000' })
    mockAnimationStarts.length = 0

    await act(async () => {
      await rerender({ color: '#123456' })
    })

    // The new color never begins at the previous fade's 1: it starts from 0,
    // so the transition frame paints the dark base, not the new color.
    expect(mockAnimationStarts).toEqual([0])
  })

  test('paints the transition frame at zero opacity, not the stale full layer', async () => {
    await expectTransitionFrame(CrossfadeHarness, { ambientOpacity: 1, expectedOpacity: 0 })
  })
})

describe('useBackgroundVeilFade', () => {
  beforeEach(() => {
    mockWithTiming.mockClear()
    mockInitialValues.length = 0
    mockAnimationStarts.length = 0
    mockObserved.length = 0
    mockLastMutable = null
  })

  test('starts the dark veil opaque and fades it out over 200ms', async () => {
    await renderVeil({ color: '#000' })

    expect(mockInitialValues).toEqual([1])
    expect(mockWithTiming).toHaveBeenCalledWith(0, { duration: BACKGROUND_FADE_MS })
  })

  test('lifts the veil again whenever the resolved background changes', async () => {
    const { rerender } = await renderVeil({ color: '#000' })

    mockWithTiming.mockClear()

    await act(async () => {
      await rerender({ color: '#123456' })
    })

    expect(mockWithTiming).toHaveBeenCalledTimes(1)
    expect(mockWithTiming).toHaveBeenCalledWith(0, { duration: BACKGROUND_FADE_MS })
  })

  test('re-raises the veil from full opacity on a color change', async () => {
    const { rerender } = await renderVeil({ color: '#000' })
    mockAnimationStarts.length = 0

    await act(async () => {
      await rerender({ color: '#123456' })
    })

    expect(mockAnimationStarts).toEqual([1])
  })

  test('paints the transition frame with the veil fully raised', async () => {
    await expectTransitionFrame(VeilHarness, { ambientOpacity: 0, expectedOpacity: 1 })
  })
})

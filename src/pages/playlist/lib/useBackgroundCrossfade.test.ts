import { act, renderHook } from '@testing-library/react-native'
import {
  BACKGROUND_FADE_MS,
  useBackgroundCrossfade,
  useBackgroundVeilFade,
} from './useBackgroundCrossfade'

const mockWithTiming = jest.fn((value: unknown, _config: unknown) => value)
const mockInitialValues: unknown[] = []

jest.mock('react-native-reanimated', () => ({
  useAnimatedStyle: (factory: () => unknown) => factory(),
  useSharedValue: (initial: unknown) => {
    const React = jest.requireActual('react')
    const ref = React.useRef(null)
    if (ref.current === null) {
      mockInitialValues.push(initial)
      ref.current = { value: initial }
    }

    return ref.current
  },
  withTiming: (value: unknown, config: unknown) => {
    mockWithTiming(value, config)

    return value
  },
}))

interface CrossfadeProps {
  color: string
}

const renderCrossfade = (initialProps: CrossfadeProps) =>
  renderHook(({ color }: CrossfadeProps) => useBackgroundCrossfade(color), { initialProps })

const renderVeil = (initialProps: CrossfadeProps) =>
  renderHook(({ color }: CrossfadeProps) => useBackgroundVeilFade(color), { initialProps })

describe('useBackgroundCrossfade', () => {
  beforeEach(() => {
    mockWithTiming.mockClear()
    mockInitialValues.length = 0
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
})

describe('useBackgroundVeilFade', () => {
  beforeEach(() => {
    mockWithTiming.mockClear()
    mockInitialValues.length = 0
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
})

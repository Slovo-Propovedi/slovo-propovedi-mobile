import { act, renderHook } from '@testing-library/react-native'
import { BACKGROUND_FADE_MS, useBackgroundCrossfade } from './useBackgroundCrossfade'

const mockWithTiming = jest.fn((value: unknown, _config: unknown) => value)

jest.mock('react-native-reanimated', () => ({
  useAnimatedStyle: (factory: () => unknown) => factory(),
  useSharedValue: (initial: unknown) => {
    const React = jest.requireActual('react')
    const ref = React.useRef(null)
    if (ref.current === null) ref.current = { value: initial }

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

describe('useBackgroundCrossfade', () => {
  beforeEach(() => {
    mockWithTiming.mockClear()
  })

  test('fades the resolved background in over 200ms', async () => {
    await renderCrossfade({ color: '#000' })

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
